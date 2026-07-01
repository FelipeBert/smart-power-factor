import asyncio
import logging
import os
from collections import defaultdict
from datetime import datetime, timezone

import boto3
from dotenv import load_dotenv
from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger("notify_sns")

DATABASE_URL  = os.environ["DATABASE_URL"]
SNS_TOPIC_ARN = os.environ["SNS_TOPIC_ARN"]
AWS_REGION    = os.getenv("AWS_REGION", "sa-east-1")

class Base(DeclarativeBase):
    pass

class Alerta(Base):
    __tablename__ = "alertas"

    id: Mapped[int]             = mapped_column(Integer, primary_key=True)
    device_id: Mapped[str]      = mapped_column(String(50))
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    tipo: Mapped[str]           = mapped_column(String(30))
    severidade: Mapped[str]     = mapped_column(String(10))
    mensagem: Mapped[str]       = mapped_column(Text)
    valor_medido: Mapped[float] = mapped_column(Float)
    valor_limite: Mapped[float] = mapped_column(Float)
    resolvido: Mapped[bool]     = mapped_column(Boolean, default=False)
    notificado_sns: Mapped[bool] = mapped_column(Boolean, default=False)

engine = create_async_engine(DATABASE_URL, echo=False, pool_pre_ping=True, pool_size=2, max_overflow=0)
SessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
sns = boto3.client("sns", region_name=AWS_REGION)

_BADGE = {"warn": "⚠️  Atenção", "critico": "🚨 Crítico"}

def _montar_email(device_id: str, alertas: list[Alerta]) -> tuple[str, str]:
    tem_critico = any(a.severidade == "critico" for a in alertas)
    nivel = "CRÍTICO" if tem_critico else "ATENÇÃO"
    subject = f"[Smart PF] {nivel} — {device_id} — {len(alertas)} alerta(s)"

    linhas = [
        "Smart Power Factor — Alertas pendentes",
        "=" * 50,
        f"Device:   {device_id}",
        f"Alertas:  {len(alertas)}",
        f"Gerado:   {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        "",
    ]

    for a in alertas:
        badge = _BADGE.get(a.severidade, a.severidade.upper())
        ts = a.timestamp.strftime("%Y-%m-%d %H:%M:%S %Z")
        linhas += [
            f"─── {ts}",
            f"  {badge}  {a.mensagem}",
            f"  Valor medido: {a.valor_medido}  |  Limite: {a.valor_limite}",
            "",
        ]

    linhas.append("Acesse o dashboard para resolver os alertas.")
    return subject, "\n".join(linhas)

async def _processar() -> None:
    async with SessionLocal() as session:
        result = await session.execute(
            select(Alerta)
            .where(Alerta.notificado_sns == False)  # noqa: E712
            .order_by(Alerta.device_id, Alerta.timestamp)
        )
        pendentes = list(result.scalars().all())

        if not pendentes:
            logger.info("Nenhum alerta pendente de notificação.")
            return

        logger.info("%d alerta(s) pendente(s).", len(pendentes))

        por_device: dict[str, list[Alerta]] = defaultdict(list)
        for a in pendentes:
            por_device[a.device_id].append(a)

        ids_ok: list[int] = []

        for device_id, alertas in por_device.items():
            subject, body = _montar_email(device_id, alertas)
            try:
                logger.info("DEBUG: Usando TopicArn: '%s'", SNS_TOPIC_ARN)
                resp = sns.publish(TopicArn=SNS_TOPIC_ARN, Subject=subject[:100], Message=body)
                logger.info("SNS enviado — device=%s MessageId=%s", device_id, resp["MessageId"])
                ids_ok.extend(a.id for a in alertas)
            except Exception as e:
                logger.error("Falha no SNS para '%s': %s", device_id, e)

        if ids_ok:
            await session.execute(
                update(Alerta).where(Alerta.id.in_(ids_ok)).values(notificado_sns=True)
            )
            await session.commit()
            logger.info("%d alerta(s) marcados como notificados.", len(ids_ok))


if __name__ == "__main__":
    asyncio.run(_processar())