"""
Motor de processamento.

O payload do firmware agora chega como [tensao_v, corrente_a, fator_potencia].
Aqui derivamos todas as grandezas e classificamos a qualidade.

Derivações:
    S (kVA) = (V × I) / 1000
    P (kW)  = S × FP
    Q (kVAr)= S × √(1 − FP²)
"""
import logging
import math
from datetime import datetime, timezone

from app.config import settings
from app.models import Leitura, Alerta

logger = logging.getLogger(__name__)

_ultimo_alerta: dict[tuple, datetime] = {}

_SEVERIDADE_MAP = {"warn": "warning", "critico": "critical"}


def _traduzir_severidade(interna: str) -> str:
    return _SEVERIDADE_MAP.get(interna, interna)


def _cooldown_ok(device_id: str, tipo: str) -> bool:
    chave = (device_id, tipo)
    ultimo = _ultimo_alerta.get(chave)
    if ultimo is None:
        return True
    return (datetime.now(timezone.utc) - ultimo).total_seconds() > settings.ALERT_COOLDOWN_SECONDS

def _registrar_cooldown(device_id: str, tipo: str):
    _ultimo_alerta[(device_id, tipo)] = datetime.now(timezone.utc)

def classifica_fp(fp: float) -> str:
    if fp >= settings.FP_MIN_OK:
        return "ok"
    if fp >= settings.FP_WARN:
        return "warn"
    return "critico"

def classifica_tensao(v: float) -> str:
    desvio = abs(v - settings.VOLTAGE_NOMINAL) / settings.VOLTAGE_NOMINAL
    if desvio <= settings.VOLTAGE_TOLERANCE * 0.5:
        return "ok"
    if desvio <= settings.VOLTAGE_TOLERANCE:
        return "warn"
    return "critico"

def classifica_frequencia(hz: float) -> str:
    if abs(hz - settings.FREQ_NOMINAL) <= 0.2:
        return "ok"
    if abs(hz - settings.FREQ_NOMINAL) <= settings.FREQ_TOLERANCE:
        return "warn"
    return "critico"

def montar_leitura_de_array(
    device_id: str,
    tensao_v: float,
    corrente_a: float,
    fator_potencia: float,
    frequencia_hz: float = 60.0,
    temperatura_c: float | None = None,
) -> Leitura:
    s_kva = round((tensao_v * corrente_a) / 1000, 4)

    p_kw  = round(s_kva * fator_potencia, 4)
    q_kvar = round(s_kva * math.sqrt(max(0.0, 1 - fator_potencia ** 2)), 4)

    return Leitura(
        device_id=device_id,
        timestamp=datetime.now(timezone.utc),
        tensao_v=tensao_v,
        corrente_a=corrente_a,
        potencia_ativa_kw=p_kw,
        potencia_reativa_kvar=q_kvar,
        frequencia_hz=frequencia_hz,
        temperatura_c=temperatura_c,
        thd_pct=None,
        fator_potencia=fator_potencia,
        potencia_aparente_kva=s_kva,
        qualidade_fp=classifica_fp(fator_potencia),
        qualidade_tensao=classifica_tensao(tensao_v),
        qualidade_frequencia=classifica_frequencia(frequencia_hz),
    )

def detectar_alertas(device_id: str, leitura: Leitura) -> list[Alerta]:
    alertas: list[Alerta] = []

    if leitura.qualidade_fp != "ok" and _cooldown_ok(device_id, "fp_baixo"):
        severidade = _traduzir_severidade(leitura.qualidade_fp)
        msg = (
            f"FP {leitura.fator_potencia:.3f} abaixo do mínimo ({settings.FP_MIN_OK}) "
            f"— risco de multa da concessionária."
        )
        alertas.append(Alerta(
            device_id=device_id,
            tipo="fp_baixo",
            severidade=severidade,
            mensagem=msg,
            valor_medido=leitura.fator_potencia,
            valor_limite=settings.FP_MIN_OK,
        ))
        _registrar_cooldown(device_id, "fp_baixo")
        logger.warning("[%s] ALERTA fp_baixo: FP=%.3f", device_id, leitura.fator_potencia)

    if leitura.qualidade_tensao != "ok" and _cooldown_ok(device_id, "tensao_fora"):
        desvio_pct = abs(leitura.tensao_v - settings.VOLTAGE_NOMINAL) / settings.VOLTAGE_NOMINAL * 100
        tolerancia_pct = settings.VOLTAGE_TOLERANCE * 100
        alertas.append(Alerta(
            device_id=device_id,
            tipo="tensao_fora",
            severidade=_traduzir_severidade(leitura.qualidade_tensao),
            mensagem=f"Tensão {leitura.tensao_v:.1f}V fora do nominal ({settings.VOLTAGE_NOMINAL}V ±{tolerancia_pct:.0f}%). Desvio: {desvio_pct:.1f}%",
            valor_medido=leitura.tensao_v,
            valor_limite=settings.VOLTAGE_NOMINAL,
        ))
        _registrar_cooldown(device_id, "tensao_fora")
        logger.warning("[%s] ALERTA tensao_fora: V=%.1f", device_id, leitura.tensao_v)

    if leitura.qualidade_frequencia != "ok" and _cooldown_ok(device_id, "freq_fora"):
        alertas.append(Alerta(
            device_id=device_id,
            tipo="freq_fora",
            severidade=_traduzir_severidade(leitura.qualidade_frequencia),
            mensagem=f"Frequência {leitura.frequencia_hz:.2f}Hz fora do padrão ({settings.FREQ_NOMINAL}Hz ±{settings.FREQ_TOLERANCE}Hz)",
            valor_medido=leitura.frequencia_hz,
            valor_limite=settings.FREQ_NOMINAL,
        ))
        _registrar_cooldown(device_id, "freq_fora")
        logger.warning("[%s] ALERTA freq_fora: Hz=%.2f", device_id, leitura.frequencia_hz)

    return alertas