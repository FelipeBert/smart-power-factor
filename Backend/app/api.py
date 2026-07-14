"""
API REST + WebSocket para o dashboard.

Endpoints:
  GET  /devices                         → lista de devices conhecidos
  GET  /devices/{device_id}/resumo      → snapshot atual (usado nos cards)
  GET  /devices/{device_id}/leituras    → histórico paginado
  GET  /devices/{device_id}/alertas     → alertas (ativos ou todos)
  GET  /devices/{device_id}/energia     → consumo agrupado por hora/dia
  WS   /ws/{device_id}                  → stream em tempo real
"""
import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_session
from app.models import Leitura, Alerta
from app.schemas import LeituraOut, AlertaOut, ResumoDevice

logger = logging.getLogger(__name__)
router = APIRouter()


class ConnectionManager:
    def __init__(self):
        self._conns: dict[str, list[WebSocket]] = {}

    async def connect(self, device_id: str, ws: WebSocket):
        await ws.accept()
        self._conns.setdefault(device_id, []).append(ws)
        logger.info("WS conectado: device=%s | total=%d", device_id, len(self._conns[device_id]))

    def disconnect(self, device_id: str, ws: WebSocket):
        if device_id in self._conns:
            self._conns[device_id].discard(ws) if hasattr(self._conns[device_id], 'discard') \
                else (self._conns[device_id].remove(ws) if ws in self._conns[device_id] else None)

    async def broadcast(self, mensagem: str):
        mortos = []
        for device_id, conns in self._conns.items():
            for ws in list(conns):
                try:
                    await ws.send_text(mensagem)
                except Exception:
                    mortos.append((device_id, ws))
        for device_id, ws in mortos:
            self.disconnect(device_id, ws)

    async def broadcast_device(self, device_id: str, mensagem: str):
        for ws in list(self._conns.get(device_id, [])):
            try:
                await ws.send_text(mensagem)
            except Exception:
                self.disconnect(device_id, ws)


manager = ConnectionManager()


async def ws_broadcast(mensagem: str):
    await manager.broadcast(mensagem)



@router.websocket("/ws/{device_id}")
async def websocket_endpoint(device_id: str, websocket: WebSocket):
    await manager.connect(device_id, websocket)
    try:
        while True:
            data = await asyncio.wait_for(websocket.receive_text(), timeout=30.0)
            if data == "ping":
                await websocket.send_text(json.dumps({"tipo": "pong"}))
    except (WebSocketDisconnect, asyncio.TimeoutError):
        manager.disconnect(device_id, websocket)
        logger.info("WS desconectado: device=%s", device_id)


@router.get("/devices", summary="Lista todos os devices com leitura registrada")
async def listar_devices(session: AsyncSession = Depends(get_session)) -> list[str]:
    result = await session.execute(
        select(Leitura.device_id).distinct().order_by(Leitura.device_id)
    )
    return [row[0] for row in result.all()]


@router.get("/devices/{device_id}/resumo", response_model=ResumoDevice)
async def resumo_device(device_id: str, session: AsyncSession = Depends(get_session)):
    ultima = await session.execute(
        select(Leitura)
        .where(Leitura.device_id == device_id)
        .order_by(desc(Leitura.timestamp))
        .limit(1)
    )
    leitura = ultima.scalar_one_or_none()
    if not leitura:
        raise HTTPException(404, detail=f"Device '{device_id}' não encontrado")

    alertas_ativos = await session.execute(
        select(func.count(Alerta.id))
        .where(Alerta.device_id == device_id, Alerta.resolvido == False)
    )

    return ResumoDevice(
        device_id=device_id,
        ultima_leitura=leitura.timestamp,
        fator_potencia=leitura.fator_potencia,
        tensao_v=leitura.tensao_v,
        corrente_a=leitura.corrente_a,
        frequencia_hz=leitura.frequencia_hz,
        potencia_ativa_kw=leitura.potencia_ativa_kw,
        potencia_reativa_kvar=leitura.potencia_reativa_kvar,
        qualidade_fp=leitura.qualidade_fp,
        alertas_ativos=alertas_ativos.scalar_one(),
    )


@router.get("/devices/{device_id}/leituras", response_model=list[LeituraOut])
async def historico_leituras(
    device_id: str,
    horas: int = Query(default=24, ge=1, le=720, description="Janela de tempo em horas"),
    limit: int = Query(default=200, ge=1, le=1000),
    session: AsyncSession = Depends(get_session),
):
    desde = datetime.now(timezone.utc) - timedelta(hours=horas)
    result = await session.execute(
        select(Leitura)
        .where(Leitura.device_id == device_id, Leitura.timestamp >= desde)
        .order_by(Leitura.timestamp.desc())
        .limit(limit)
    )
    leituras = result.scalars().all()
    return list(reversed(leituras))


@router.get("/devices/{device_id}/alertas", response_model=list[AlertaOut])
async def listar_alertas(
    device_id: str,
    apenas_ativos: bool = Query(default=True),
    limit: int = Query(default=50, ge=1, le=200),
    session: AsyncSession = Depends(get_session),
):
    query = select(Alerta).where(Alerta.device_id == device_id)
    if apenas_ativos:
        query = query.where(Alerta.resolvido == False)
    query = query.order_by(desc(Alerta.timestamp)).limit(limit)
    result = await session.execute(query)
    return result.scalars().all()


@router.patch("/alertas/{alerta_id}/resolver", summary="Marca alerta como resolvido")
async def resolver_alerta(alerta_id: int, session: AsyncSession = Depends(get_session)):
    alerta = await session.get(Alerta, alerta_id)
    if not alerta:
        raise HTTPException(404, detail="Alerta não encontrado")
    alerta.resolvido = True
    await session.commit()
    return {"status": "ok", "alerta_id": alerta_id}


@router.get("/devices/{device_id}/energia", summary="Consumo agrupado por hora (kWh estimado)")
async def energia_por_hora(
    device_id: str,
    horas: int = Query(default=24, ge=1, le=168),
    session: AsyncSession = Depends(get_session),
):
    desde = datetime.now(timezone.utc) - timedelta(hours=horas)

    hora_trunc = func.date_trunc("hour", Leitura.timestamp).label("hora")

    result = await session.execute(
        select(
            hora_trunc,
            func.avg(Leitura.potencia_ativa_kw).label("kw_medio"),
            func.avg(Leitura.potencia_reativa_kvar).label("kvar_medio"),
            func.avg(Leitura.fator_potencia).label("fp_medio"),
            func.count(Leitura.id).label("amostras"),
        )
        .where(Leitura.device_id == device_id, Leitura.timestamp >= desde)
        .group_by(hora_trunc)
        .order_by(hora_trunc)
    )

    return [
        {
            "hora": row.hora.isoformat(),
            "kw_medio": round(row.kw_medio, 3),
            "kwh_estimado": round(row.kw_medio * 1, 3),  # média × 1h
            "kvar_medio": round(row.kvar_medio, 3),
            "fp_medio": round(row.fp_medio, 4),
            "amostras": row.amostras,
        }
        for row in result.all()
    ]