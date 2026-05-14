"""
Simulador de dispositivo ESP32.

Publica mensagens MQTT reais no broker no formato acordado com o firmware:
    [tensao_v, corrente_a, fator_potencia]

O device_id vai no tópico MQTT, não no payload:
    smartpf/device/{device_id}/data

O backend deriva potência ativa, reativa e aparente:
    S (kVA) = (V × I) / 1000
    P (kW)  = S × FP
    Q (kVAr)= S × sqrt(1 - FP²)

Uso:
    pip install paho-mqtt

    python simulate_device.py                          # normal, loop infinito
    python simulate_device.py --cenario fp_baixo       # gera alertas warn
    python simulate_device.py --cenario fp_critico     # gera alertas critico
    python simulate_device.py --cenario tensao_alta    # tensão fora do range
    python simulate_device.py --count 50 --intervalo 0.2

    # Dois devices ao mesmo tempo (terminais separados):
    python simulate_device.py --device esp32-planta-01
    python simulate_device.py --device esp32-planta-02 --cenario fp_baixo
"""
import argparse
import json
import math
import random
import time

import paho.mqtt.client as mqtt


def gerar_leitura(cenario: str, t: float) -> list:
    ruido = lambda amp=0.01: (random.random() - 0.5) * 2 * amp

    if cenario == "normal":
        tensao   = round(220.0 + 3 * math.sin(t / 60) + ruido(2), 1)
        corrente = round(8.5 + 0.5 * math.sin(t / 30) + ruido(0.3), 2)
        fp       = round(min(0.999, 0.95 + 0.02 * math.sin(t / 20) + ruido(0.01)), 3)

    elif cenario == "fp_baixo":
        tensao   = round(220.0 + ruido(2), 1)
        corrente = round(9.0 + ruido(0.4), 2)
        fp       = round(min(0.91, max(0.87, 0.89 + 0.02 * math.sin(t / 15) + ruido(0.01))), 3)

    elif cenario == "fp_critico":
        tensao   = round(220.0 + ruido(2), 1)
        corrente = round(10.0 + ruido(0.5), 2)
        fp       = round(min(0.86, max(0.70, 0.83 + ruido(0.03))), 3)

    elif cenario == "tensao_alta":
        tensao   = round(252.0 + ruido(3), 1)   # +14.5% do nominal
        corrente = round(8.4 + ruido(0.4), 2)
        fp       = round(min(0.999, 0.94 + ruido(0.01)), 3)

    elif cenario == "thd_alto":
        tensao   = round(221.0 + ruido(2), 1)
        corrente = round(8.0 + ruido(0.4), 2)
        fp       = round(min(0.999, 0.91 + ruido(0.01)), 3)

    else:
        raise ValueError(
            f"Cenário desconhecido: '{cenario}'. "
            "Use: normal, fp_baixo, fp_critico, tensao_alta, thd_alto"
        )

    return [tensao, corrente, fp]


def on_connect(client, userdata, flags, reason_code, properties=None):
    if reason_code == 0:
        print("✓ Conectado ao broker MQTT")
    else:
        print(f"✗ Falha na conexão: código {reason_code}")


def on_publish(client, userdata, mid, reason_code=None, properties=None):
    pass


def criar_cliente(host: str, port: int) -> mqtt.Client:
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.on_connect = on_connect
    client.on_publish = on_publish
    client.connect(host, port, keepalive=60)
    client.loop_start()
    return client


def simular(device_id: str, cenario: str, host: str, port: int,
            count: int, intervalo: float):

    topico = f"smartpf/device/{device_id}/data"

    print(f"\n{'='*60}")
    print(f"  Smart Power Factor — Simulador de Dispositivo")
    print(f"{'='*60}")
    print(f"  Device ID  : {device_id}")
    print(f"  Cenário    : {cenario}")
    print(f"  Broker     : {host}:{port}")
    print(f"  Tópico     : {topico}")
    print(f"  Formato    : [tensao_v, corrente_a, fator_potencia]")
    print(f"  Mensagens  : {'∞ (Ctrl+C para parar)' if count == 0 else count}")
    print(f"  Intervalo  : {intervalo}s")
    print(f"{'='*60}\n")

    client = criar_cliente(host, port)
    time.sleep(1)

    t_start = time.time()
    enviadas = 0

    try:
        while count == 0 or enviadas < count:
            t = time.time() - t_start

            # Payload que vai pro broker: [tensao_v, corrente_a, fp]
            leitura = gerar_leitura(cenario, t)
            client.publish(topico, json.dumps(leitura), qos=1)

            # Métricas derivadas — só para visualização no terminal
            tensao_v, corrente_a, fp = leitura
            s = (tensao_v * corrente_a) / 1000
            p = round(s * fp, 3)
            q = round(s * math.sqrt(max(0.0, 1 - fp ** 2)), 3)
            status = "✓" if fp >= 0.92 else ("⚠" if fp >= 0.87 else "✗")

            print(
                f"[{enviadas+1:04d}] {status} "
                f"payload={leitura}  →  "
                f"FP={fp:.3f}  V={tensao_v:.1f}V  I={corrente_a:.2f}A  "
                f"P={p:.3f}kW  Q={q:.3f}kVAr"
            )

            enviadas += 1
            time.sleep(intervalo)

    except KeyboardInterrupt:
        print(f"\n\nSimulação encerrada. {enviadas} mensagens enviadas.")

    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Simulador de dispositivo ESP32 para o Smart Power Factor"
    )
    parser.add_argument("--device", default="esp32-dev-01", help="ID do dispositivo")
    parser.add_argument(
        "--cenario",
        default="normal",
        choices=["normal", "fp_baixo", "fp_critico", "tensao_alta", "thd_alto"],
        help="Cenário de simulação",
    )
    parser.add_argument("--host", default="localhost", help="Host do broker MQTT")
    parser.add_argument("--port", type=int, default=1883, help="Porta do broker MQTT")
    parser.add_argument("--count", type=int, default=0, help="Número de mensagens (0 = infinito)")
    parser.add_argument("--intervalo", type=float, default=2.0, help="Segundos entre mensagens")
    args = parser.parse_args()

    simular(
        device_id=args.device,
        cenario=args.cenario,
        host=args.host,
        port=args.port,
        count=args.count,
        intervalo=args.intervalo,
    )