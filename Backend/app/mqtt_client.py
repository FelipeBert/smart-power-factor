"""
Cliente MQTT assíncrono.

Formato de payload esperado (definido pelo firmware/Felipe):
    [tensao_v, corrente_a, fator_potencia]
    ex: [220, 3.7, 0.9]

O device_id é extraído do tópico:
    smartpf/device/{device_id}/data  →  split('/')[2]

Fluxo por mensagem recebida:
  1. Parse do JSON (espera lista de 3 números)
  2. Extrai device_id do tópico
  3. Deriva P, Q, S no processing
  4. Detecta alertas
  5. Persiste no banco
  6. Broadcast via WebSocket para o dashboard
"""
import asyncio
import json
import logging
import ssl
from typing import Callable

import paho.mqtt.client as mqtt

from app.config import settings
from app.database import AsyncSessionLocal
from app.processing import montar_leitura_de_array, detectar_alertas

logger = logging.getLogger(__name__)

_ws_broadcast: Callable | None = None


def registrar_broadcast(fn: Callable):
    global _ws_broadcast
    _ws_broadcast = fn


# ── Handlers MQTT ─────────────────────────────────────────────────────────────

def _on_connect(client, userdata, flags, reason_code, properties=None):
    if reason_code == 0:
        logger.info("MQTT conectado ao broker %s:%d", settings.MQTT_HOST, settings.MQTT_PORT)
        client.subscribe(settings.MQTT_TOPIC, qos=1)
        logger.info("Subscrito em '%s'", settings.MQTT_TOPIC)
    else:
        logger.error("Falha na conexão MQTT — código %s", reason_code)


def _on_disconnect(client, userdata, flags, reason_code, properties=None):
    if reason_code != 0:
        logger.warning("MQTT desconectado (código %s) — reconectando...", reason_code)


def _on_message(client, userdata, msg):
    loop: asyncio.AbstractEventLoop = userdata["loop"]
    asyncio.run_coroutine_threadsafe(_processar_mensagem(msg), loop)


async def _processar_mensagem(msg: mqtt.MQTTMessage):
    """Pipeline completo: parse do array → derive → save → broadcast."""

    # ── 1. Parse do JSON ──────────────────────────────────────────────────────
    try:
        raw = json.loads(msg.payload.decode())
    except (json.JSONDecodeError, UnicodeDecodeError):
        logger.warning("Payload não é JSON válido no tópico '%s': %s", msg.topic, msg.payload[:80])
        return

    # ── 2. Valida que é um array [V, I, FP] ───────────────────────────────────
    if not isinstance(raw, list) or len(raw) != 3:
        logger.warning(
            "Formato inválido em '%s': esperado [tensao_v, corrente_a, fp], recebido: %s",
            msg.topic, raw,
        )
        return

    try:
        tensao_v, corrente_a, fator_potencia = float(raw[0]), float(raw[1]), float(raw[2])
    except (TypeError, ValueError) as e:
        logger.warning("Valores não numéricos em '%s': %s — erro: %s", msg.topic, raw, e)
        return

    # ── 3. Extrai device_id do tópico: smartpf/device/{device_id}/data ────────
    partes = msg.topic.split("/")
    if len(partes) < 3:
        logger.warning("Tópico inesperado: '%s'", msg.topic)
        return
    device_id = partes[2]

    # ── 4. Sanidade básica dos valores ────────────────────────────────────────
    if not (0 < tensao_v < 500):
        logger.warning("[%s] Tensão fora do range: %.1f V", device_id, tensao_v)
        return
    if not (0 <= corrente_a < 1000):
        logger.warning("[%s] Corrente inválida: %.2f A", device_id, corrente_a)
        return
    if not (0 < fator_potencia <= 1.0):
        logger.warning("[%s] FP inválido: %.3f", device_id, fator_potencia)
        return

    # ── 5. Montagem do objeto ORM + alertas ───────────────────────────────────
    leitura = montar_leitura_de_array(device_id, tensao_v, corrente_a, fator_potencia)
    alertas = detectar_alertas(device_id, leitura)

    # ── 6. Persistência ───────────────────────────────────────────────────────
    async with AsyncSessionLocal() as session:
        session.add(leitura)
        for alerta in alertas:
            session.add(alerta)
        await session.commit()
        await session.refresh(leitura)

    logger.debug(
        "[%s] array=%s → FP=%.3f P=%.3fkW Q=%.3fkVAr | alertas=%d",
        device_id, raw, leitura.fator_potencia,
        leitura.potencia_ativa_kw, leitura.potencia_reativa_kvar, len(alertas),
    )

    # ── 7. Broadcast WebSocket ────────────────────────────────────────────────
    if _ws_broadcast:
        evento = {
            "tipo": "leitura",
            "device_id": leitura.device_id,
            "timestamp": leitura.timestamp.isoformat(),
            "fator_potencia": leitura.fator_potencia,
            "tensao_v": leitura.tensao_v,
            "corrente_a": leitura.corrente_a,
            "frequencia_hz": leitura.frequencia_hz,
            "potencia_ativa_kw": leitura.potencia_ativa_kw,
            "potencia_reativa_kvar": leitura.potencia_reativa_kvar,
            "potencia_aparente_kva": leitura.potencia_aparente_kva,
            "qualidade_fp": leitura.qualidade_fp,
            "alertas_novos": len(alertas),
        }
        await _ws_broadcast(json.dumps(evento))


# ── Inicialização ──────────────────────────────────────────────────────────────

def criar_cliente_mqtt(loop: asyncio.AbstractEventLoop) -> mqtt.Client:
    client = mqtt.Client(
        mqtt.CallbackAPIVersion.VERSION2,
        client_id="smartpf-backend",
        userdata={"loop": loop},
    )

    if settings.MQTT_USERNAME:
        client.username_pw_set(settings.MQTT_USERNAME, settings.MQTT_PASSWORD)

    if settings.MQTT_USE_TLS:
        client.tls_set(cert_reqs=ssl.CERT_REQUIRED, tls_version=ssl.PROTOCOL_TLS_CLIENT)
        client.tls_insecure_set(False)

    client.on_connect = _on_connect
    client.on_disconnect = _on_disconnect
    client.on_message = _on_message

    return client


def iniciar_mqtt(loop: asyncio.AbstractEventLoop) -> mqtt.Client:
    client = criar_cliente_mqtt(loop)
    client.connect(settings.MQTT_HOST, settings.MQTT_PORT, keepalive=60)
    client.loop_start()
    return client