# Smart Power Factor

Monitoramento IoT de fator de potência em tempo real. Backend em Python (FastAPI + MQTT) + Dashboard React.

---

## Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e **aberto**
- [Python 3.10+](https://www.python.org/downloads/) instalado localmente
- [Git](https://git-scm.com/)

---

## Subindo o projeto do zero

### 1. Clonar o repositório

```bash
git clone https://github.com/FelipeBert/smart-power-factor.git
cd smart-power-factor
```

### 2. Subir o ambiente

```bash
docker compose up --build -d
```

Aguarda os três containers ficarem verdes:

```
✓ Container smartpf-mqtt      Healthy
✓ Container smartpf-api       Healthy
✓ Container smartpf-frontend  Started
```

### 3. Instalar a dependência do simulador

```bash
pip install paho-mqtt
```

### 4. Popular o banco com os dados de teste

```bash
python feed_from_file.py --file teste.txt
```

### 5. Abrir o dashboard

Acesse **http://localhost:5173** no browser.

## Endpoints da API

A documentação interativa fica em **http://localhost:8000/docs**

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/v1/devices` | Lista devices com leitura registrada |
| GET | `/api/v1/devices/{id}/resumo` | Snapshot atual do device |
| GET | `/api/v1/devices/{id}/leituras` | Histórico de leituras |
| GET | `/api/v1/devices/{id}/alertas` | Alertas gerados |
| GET | `/api/v1/devices/{id}/energia` | Consumo agrupado por hora |

---

## Formato do payload MQTT

O ESP32 (ou simulador) publica no tópico `smartpf/device/{device_id}/data` um array JSON:

```json
[tensao_v, corrente_a, fator_potencia]
```

Exemplo:
```json
[220, 3.7, 0.95]
```

O backend deriva automaticamente potência ativa (kW), reativa (kVAr) e aparente (kVA).

---

## Limpar o banco e começar do zero

```bash
docker compose down -v
docker compose up -d
python feed_from_file.py --file teste.txt
```

A flag `-v` apaga os volumes (banco incluído). O banco é recriado automaticamente na próxima inicialização.

---

## Estrutura do projeto

```
smart-power-factor/
├── docker-compose.yml
├── feed_from_file.py       alimenta o banco a partir de um arquivo
├── simulate_device.py      simula leituras em tempo real
├── teste.txt               dados de exemplo
├── Backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   ├── mosquitto/config/   configuração do broker MQTT
│   └── app/
│       ├── main.py         inicialização
│       ├── config.py       variáveis de ambiente
│       ├── models.py       tabelas do banco
│       ├── schemas.py      validação dos payloads
│       ├── database.py     conexão com o banco
│       ├── processing.py   cálculo de FP e motor de alertas
│       ├── mqtt_client.py  recebe dados do broker
│       └── api.py          endpoints REST e WebSocket
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── pages/Dashboard.jsx
        ├── components/
        └── services/
            ├── api.js        chamadas REST
            └── websocket.js  stream em tempo real
```