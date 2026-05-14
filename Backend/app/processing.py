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
from datetime import datetime

from app.config import settings
from app.models import Leitura, Alerta

logger = logging.getLogger(__name__)

# Cache de cooldown: evita flood de alertas repetidos
# chave = (device_id, tipo_alerta) → datetime do último alerta
_ultimo_alerta: dict[tuple, datetime] = {}


def _cooldown_ok(device_id: str, tipo: str) -> bool:
    chave = (device_id, tipo)
    ultimo = _ultimo_alerta.get(chave)
    if ultimo is None:
        return True
    return (datetime.utcnow() - ultimo).total_seconds() > settings.ALERT_COOLDOWN_SECONDS


def _registrar_cooldown(device_id: str, tipo: str):
    _ultimo_alerta[(device_id, tipo)] = datetime.utcnow()


# ── Classificadores ────────────────────────────────────────────────────────────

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


# ── Montagem do ORM a partir do array [V, I, FP] ──────────────────────────────

def montar_leitura_de_array(
    device_id: str,
    tensao_v: float,
    corrente_a: float,
    fator_potencia: float,
    frequencia_hz: float = 60.0,   # frequência padrão; será enviada pelo hw futuramente
    temperatura_c: float | None = None,
) -> Leitura:
    """
    Recebe os 3 valores do array e constrói o objeto ORM completo,
    derivando potências e classificando qualidade.
    """
    # Potência aparente
    s_kva = round((tensao_v * corrente_a) / 1000, 4)

    # Potência ativa e reativa
    p_kw  = round(s_kva * fator_potencia, 4)
    q_kvar = round(s_kva * math.sqrt(max(0.0, 1 - fator_potencia ** 2)), 4)

    return Leitura(
        device_id=device_id,
        timestamp=datetime.utcnow(),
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


# ── Motor de alertas ──────────────────────────────────────────────────────────

def detectar_alertas(device_id: str, leitura: Leitura) -> list[Alerta]:
    """Avalia regras e retorna lista de Alerta para salvar."""
    alertas: list[Alerta] = []

    # Regra 1 — Fator de potência
    if leitura.qualidade_fp != "ok" and _cooldown_ok(device_id, "fp_baixo"):
        severidade = "warn" if leitura.qualidade_fp == "warn" else "critico"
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

    # Regra 2 — Tensão fora do range
    if leitura.qualidade_tensao != "ok" and _cooldown_ok(device_id, "tensao_fora"):
        desvio_pct = abs(leitura.tensao_v - settings.VOLTAGE_NOMINAL) / settings.VOLTAGE_NOMINAL * 100
        alertas.append(Alerta(
            device_id=device_id,
            tipo="tensao_fora",
            severidade=leitura.qualidade_tensao,
            mensagem=f"Tensão {leitura.tensao_v:.1f}V fora do nominal ({settings.VOLTAGE_NOMINAL}V ±10%). Desvio: {desvio_pct:.1f}%",
            valor_medido=leitura.tensao_v,
            valor_limite=settings.VOLTAGE_NOMINAL,
        ))
        _registrar_cooldown(device_id, "tensao_fora")

    # Regra 3 — Frequência fora do range
    if leitura.qualidade_frequencia != "ok" and _cooldown_ok(device_id, "freq_fora"):
        alertas.append(Alerta(
            device_id=device_id,
            tipo="freq_fora",
            severidade=leitura.qualidade_frequencia,
            mensagem=f"Frequência {leitura.frequencia_hz:.2f}Hz fora do padrão ({settings.FREQ_NOMINAL}Hz ±{settings.FREQ_TOLERANCE}Hz)",
            valor_medido=leitura.frequencia_hz,
            valor_limite=settings.FREQ_NOMINAL,
        ))
        _registrar_cooldown(device_id, "freq_fora")

    return alertas