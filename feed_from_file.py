"""
Alimenta a API com dados de um arquivo de teste.

Cada linha do arquivo deve ser um array JSON: [tensao_v, corrente_a, fator_potencia]

Uso:
    python feed_from_file.py                          # usa teste.txt por padrão
    python feed_from_file.py --file meus_dados.txt
    python feed_from_file.py --device esp32-planta-01
    python feed_from_file.py --intervalo 0            # sem delay, envia tudo de uma vez
"""
import argparse
import json
import math
import time

import paho.mqtt.client as mqtt


def on_connect(client, userdata, flags, reason_code, properties=None):
    if reason_code == 0:
        print("✓ Conectado ao broker MQTT\n")
    else:
        print(f"✗ Falha na conexão: código {reason_code}")
        exit(1)


def feed(arquivo: str, device_id: str, host: str, port: int, intervalo: float):
    linhas = []
    with open(arquivo, "r") as f:
        for i, linha in enumerate(f, 1):
            linha = linha.strip()
            if not linha:
                continue
            try:
                dados = json.loads(linha)
                if not isinstance(dados, list) or len(dados) != 3:
                    print(f"  [linha {i}] Ignorada — formato inválido: {linha}")
                    continue
                tensao_v, corrente_a, fp = float(dados[0]), float(dados[1]), float(dados[2])
                linhas.append([tensao_v, corrente_a, fp])
            except (json.JSONDecodeError, ValueError):
                print(f"  [linha {i}] Ignorada — não é JSON válido: {linha}")

    if not linhas:
        print("Nenhuma linha válida encontrada no arquivo.")
        return

    topico = f"smartpf/device/{device_id}/data"

    print(f"{'='*58}")
    print(f"  Smart Power Factor — Feed de Arquivo")
    print(f"{'='*58}")
    print(f"  Arquivo   : {arquivo}")
    print(f"  Device ID : {device_id}")
    print(f"  Broker    : {host}:{port}")
    print(f"  Tópico    : {topico}")
    print(f"  Leituras  : {len(linhas)}")
    print(f"  Intervalo : {intervalo}s")
    print(f"{'='*58}\n")

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.on_connect = on_connect
    client.connect(host, port, keepalive=60)
    client.loop_start()
    time.sleep(1)

    enviadas = 0
    erros = 0

    for dados in linhas:
        tensao_v, corrente_a, fp = dados

        result = client.publish(topico, json.dumps(dados), qos=1)

        s = (tensao_v * corrente_a) / 1000
        p = round(s * fp, 3)
        q = round(s * math.sqrt(max(0.0, 1 - fp ** 2)), 3)
        status = "✓" if fp >= 0.92 else ("⚠" if fp >= 0.87 else "✗")

        print(
            f"[{enviadas+1:03d}/{len(linhas)}] {status} "
            f"{dados}  →  FP={fp:.3f}  P={p:.3f}kW  Q={q:.3f}kVAr"
        )

        enviadas += 1

        if intervalo > 0:
            time.sleep(intervalo)

    client.loop_stop()
    client.disconnect()

    print(f"\n{'='*58}")
    print(f"  Concluído: {enviadas} enviadas, {erros} erros")
    print(f"{'='*58}")
    print(f"\nVerifique os dados:")
    print(f"  curl http://localhost:8000/api/v1/devices/{device_id}/resumo")
    print(f"  curl http://localhost:8000/api/v1/devices/{device_id}/leituras?limit=10")
    print(f"  curl http://localhost:8000/api/v1/devices/{device_id}/alertas")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Alimenta a API com dados de um arquivo")
    parser.add_argument("--file", default="teste.txt", help="Arquivo com os arrays de leitura")
    parser.add_argument("--device", default="esp32-dev-01", help="ID do dispositivo")
    parser.add_argument("--host", default="localhost", help="Host do broker MQTT")
    parser.add_argument("--port", type=int, default=1883, help="Porta do broker MQTT")
    parser.add_argument("--intervalo", type=float, default=0.1,
                        help="Segundos entre cada envio (0 = sem delay)")
    args = parser.parse_args()

    feed(
        arquivo=args.file,
        device_id=args.device,
        host=args.host,
        port=args.port,
        intervalo=args.intervalo,
    )