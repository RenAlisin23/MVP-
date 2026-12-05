"""Demostración para el jurado: levanta el servicio y la app en la red local y deja un QR en el Escritorio.

    py demo_jurado.py                 # usa la IP de la red por la que sale esta PC
    py demo_jurado.py --ip 10.19.4.21 # si la PC tiene varias redes (WiFi + cable), elige la del jurado

El celular del jurado debe estar en la misma red WiFi. Ctrl+C detiene todo.
"""
import argparse
import random
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import qrcode
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent
DEMO = RAIZ / "servicio" / "datos" / "demo.csv"
PRUEBA = Path.home() / "Desktop" / "data-league-2026-reto-1" / "datos" / "prueba.csv"
QR = Path.home() / "Desktop" / "QR jurado CreditPulse.png"
PUERTO_APP, PUERTO_API = 5173, 8000


def crear_muestra(origen, n, semilla=7):
    """Copia n filas al azar de la tabla de prueba, tal cual vienen (sin reformatear números)."""
    lineas = origen.read_text(encoding="utf-8-sig").splitlines()
    filas = random.Random(semilla).sample(lineas[1:], min(n, len(lineas) - 1))
    DEMO.parent.mkdir(exist_ok=True)
    DEMO.write_text("\n".join([lineas[0], *filas]) + "\n", encoding="utf-8")


def ip_local():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(("8.8.8.8", 80))  # no envía nada: solo elige la interfaz de salida
        return s.getsockname()[0]


def guardar_qr(url, destino):
    qr = qrcode.QRCode(border=3, box_size=12)
    qr.add_data(url)
    img = qr.make_image(fill_color="#0f172a", back_color="white").convert("RGB")
    lienzo = Image.new("RGB", (img.width, img.height + 110), "white")
    lienzo.paste(img, (0, 0))
    dibujo = ImageDraw.Draw(lienzo)
    try:
        grande, chica = ImageFont.truetype("arialbd.ttf", 34), ImageFont.truetype("arial.ttf", 24)
    except OSError:
        grande = chica = ImageFont.load_default()
    for texto, fuente, y in (("CreditPulse AI · demo", grande, img.height), (url, chica, img.height + 50)):
        ancho = dibujo.textlength(texto, font=fuente)
        dibujo.text(((lienzo.width - ancho) / 2, y), texto, fill="#334155", font=fuente)
    lienzo.save(destino)


def responde(url):
    try:
        urllib.request.urlopen(url, timeout=2)
        return True
    except OSError:
        return False


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--ip", help="IP de esta PC en la red del jurado")
    p.add_argument("--prueba", type=Path, default=PRUEBA, help="tabla de clientes de la que sale la muestra")
    p.add_argument("--clientes", type=int, default=400, help="tamaño de la muestra de demostración")
    a = p.parse_args()

    if not DEMO.exists():
        crear_muestra(a.prueba, a.clientes)
        print(f"Muestra de {a.clientes} clientes -> {DEMO}")
    url = f"http://{a.ip or ip_local()}:{PUERTO_APP}/?demo"
    guardar_qr(url, QR)

    procesos = []
    if not responde(f"http://127.0.0.1:{PUERTO_API}/salud"):
        procesos.append(subprocess.Popen([sys.executable, "api.py", str(PUERTO_API)], cwd=RAIZ / "servicio"))
    procesos.append(subprocess.Popen("npm run demo", cwd=RAIZ, shell=True))
    print(f"\nApp para el jurado: {url}\nQR: {QR}\nCtrl+C para detener.\n")
    try:
        while all(proc.poll() is None for proc in procesos):
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        for proc in procesos:  # /T: npm deja a node como proceso hijo
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True)


if __name__ == "__main__":
    main()
