"""
Ponto de entrada da aplicação.
Responsável por:
- Criar as tabelas no banco na inicialização
- Iniciar o cliente MQTT em background
- Montar o roteador FastAPI
"""
import asyncio
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.mqtt_client import iniciar_mqtt, registrar_broadcast
from app.api import router, ws_broadcast

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Smart Power Factor — Backend",
    description="API de monitoramento IoT de fator de potência",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api/v1")


@app.on_event("startup")
async def startup():
    await init_db()
    logger.info("Banco de dados inicializado")

    registrar_broadcast(ws_broadcast)

    loop = asyncio.get_running_loop()
    iniciar_mqtt(loop)
    logger.info("Cliente MQTT iniciado")


@app.get("/health", tags=["infra"])
async def health():
    return {"status": "ok"}
