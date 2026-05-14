# Smart Power Factor — Backend

API de monitoramento IoT de fator de potência. FastAPI + MQTT + SQLite.

---

## Subir o ambiente em 2 comandos

```bash
# 1. Clonar / entrar na pasta do projeto
cd smart_power_factor

# 2. Subir tudo (broker MQTT + API)
docker compose up --build
```

Aguarde as mensagens:
```
smartpf-api  | INFO  Banco de dados inicializado
smartpf-api  | INFO  MQTT conectado ao broker mqtt:1883
smartpf-api  | INFO  Subscrito em 'smartpf/device/+/data'
```

A API está em `http://localhost:8000`
Documentação interativa: `http://localhost:8000/docs`

---

## Testar sem o hardware (simulador)

O `simulate_device.py` publica mensagens MQTT reais no broker, ativando
todo o pipeline: validação → cálculo → banco → WebSocket.

### Instalação rápida do simulador (fora do Docker)

```bash
pip install paho-mqtt
```

### Cenários disponíveis

```bash
# FP saudável (~0.95) — nenhum alerta deve aparecer
python simulate_device.py --cenario normal

# FP entre 0.87–0.91 — gera alertas "warn"
python simulate_device.py --cenario fp_baixo

# FP abaixo de 0.87 — gera alertas "critico"
python simulate_device.py --cenario fp_critico

# Tensão em ~252V (+15%) — alerta de tensão fora do range
python simulate_device.py --cenario tensao_alta

# THD acima de 5% — alerta de distorção harmônica
python simulate_device.py --cenario thd_alto
```

### Simular dois devices ao mesmo tempo

Abra dois terminais:
```bash
# Terminal 1
python simulate_device.py --device esp32-planta-01 --cenario normal

# Terminal 2
python simulate_device.py --device esp32-planta-02 --cenario fp_baixo
```

### Disparo rápido de leituras para popular o banco

```bash
# 100 leituras com intervalo de 0.1s
python simulate_device.py --count 100 --intervalo 0.1
```

---

## Verificar o que chegou no banco

### Opção 1 — HTTP com requests.http

Abra `requests.http` no VS Code com a extensão **REST Client** e clique
em "Send Request" em cada bloco. Ou importe no Insomnia/Postman.

### Opção 2 — Documentação interativa

Acesse `http://localhost:8000/docs`, expanda qualquer endpoint e clique
em "Try it out".

### Opção 3 — curl direto

```bash
# Listar devices conhecidos
curl http://localhost:8000/api/v1/devices

# Snapshot atual
curl http://localhost:8000/api/v1/devices/esp32-dev-01/resumo | python -m json.tool

# Últimas leituras
curl "http://localhost:8000/api/v1/devices/esp32-dev-01/leituras?horas=1&limit=10" | python -m json.tool

# Alertas ativos
curl http://localhost:8000/api/v1/devices/esp32-dev-01/alertas | python -m json.tool

# Energia agrupada por hora
curl "http://localhost:8000/api/v1/devices/esp32-dev-01/energia?horas=8" | python -m json.tool
```

### Opção 4 — Inspecionar o banco SQLite diretamente

```bash
# Entrar no container da API
docker exec -it smartpf-api bash

# Abrir o banco com sqlite3
sqlite3 /app/data/smartpf.db

# Comandos úteis dentro do sqlite3:
.tables
SELECT COUNT(*) FROM leituras;
SELECT device_id, fator_potencia, qualidade_fp, timestamp FROM leituras ORDER BY timestamp DESC LIMIT 10;
SELECT tipo, severidade, mensagem FROM alertas ORDER BY timestamp DESC LIMIT 5;
.quit
```

---

## Fluxo completo de um teste

```
docker compose up              ← broker + API no ar
        ↓
python simulate_device.py      ← publica MQTT a cada 2s
        ↓
API recebe → valida → calcula FP → detecta alertas → salva no banco
        ↓
GET /devices/esp32-dev-01/resumo    ← snapshot atual
GET /devices/esp32-dev-01/leituras  ← histórico
GET /devices/esp32-dev-01/alertas   ← alertas gerados
```

---

## Estrutura do projeto

```
smart_power_factor/
├── app/
│   ├── config.py        variáveis de ambiente
│   ├── models.py        tabelas SQLAlchemy (Leitura, Alerta)
│   ├── schemas.py       validação Pydantic (PayloadESP32)
│   ├── database.py      sessão async com o banco
│   ├── processing.py    cálculo de FP + motor de alertas
│   ├── mqtt_client.py   subscriber MQTT → pipeline
│   ├── api.py           endpoints REST + WebSocket
│   └── main.py          inicialização
├── mosquitto/
│   └── config/
│       └── mosquitto.conf
├── tests/
│   └── test_processing.py
├── simulate_device.py   simulador de ESP32
├── requests.http        coleção de chamadas HTTP
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## Rodar os testes unitários

```bash
# Dentro do container
docker exec -it smartpf-api pytest tests/ -v

# Ou localmente (com as dependências instaladas)
pytest tests/ -v
```

---

## Próximos passos para produção

| Item | O que fazer |
|------|-------------|
| Banco | Trocar `DATABASE_URL` por `postgresql+asyncpg://...` no `.env` |
| MQTT seguro | `MQTT_USE_TLS=true` + credenciais no `.env` |
| CORS | Substituir `allow_origins=["*"]` pelo domínio real do dashboard |
| Deploy | `docker compose up -d` em qualquer VPS ou container service (Azure ACI, AWS ECS) |