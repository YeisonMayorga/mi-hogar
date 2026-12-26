"""Genera los sonidos de notificación de assets/sonidos. Uso: python scripts/generar-sonidos.py

Son síntesis propias, sin muestras de terceros. Requiere numpy.
Los nombres deben coincidir con src/lib/sonidos.ts y con app.json.
"""

import wave
from pathlib import Path

import numpy as np

HZ = 24_000
DESTINO = Path(__file__).parent.parent / "assets" / "sonidos"
azar = np.random.default_rng(7)


def tiempo(segundos):
    return np.arange(int(HZ * segundos)) / HZ


def nota(numero):
    """Frecuencia de una nota MIDI: 69 es el La de 440 Hz."""
    return 440 * 2 ** ((numero - 69) / 12)


def golpe(frecuencia, segundos, parciales, ataque=0.003):
    """Suma de parciales (múltiplo, volumen, caída) que se apagan solos."""
    t = tiempo(segundos)
    onda = sum(v * np.sin(2 * np.pi * frecuencia * m * t) * np.exp(-t * c) for m, v, c in parciales)
    return onda * np.minimum(t / ataque, 1)


def barrido(desde, hasta, segundos, caida=0.0, curva=1.0):
    t = tiempo(segundos)
    frecuencia = desde + (hasta - desde) * (t / segundos) ** curva
    onda = np.sin(2 * np.pi * np.cumsum(frecuencia) / HZ)
    borde = np.minimum(np.minimum(t, segundos - t) / 0.006, 1)
    return onda * borde * np.exp(-t * caida)


def cuerda(frecuencia, segundos, brillo=0.5, apagado=0.996):
    """Cuerda pulsada (Karplus-Strong)."""
    periodo = int(HZ / frecuencia)
    linea = azar.uniform(-1, 1, periodo)
    linea -= linea.mean()
    salida = np.empty(int(HZ * segundos))
    for i in range(len(salida)):
        j = i % periodo
        salida[i] = linea[j]
        linea[j] = apagado * (brillo * linea[j] + (1 - brillo) * linea[(j + 1) % periodo])
    return salida


def secuencia(eventos):
    """Mezcla pares (segundo en que empieza, onda)."""
    largo = max(int(inicio * HZ) + len(onda) for inicio, onda in eventos)
    mezcla = np.zeros(largo)
    for inicio, onda in eventos:
        i = int(inicio * HZ)
        mezcla[i : i + len(onda)] += onda
    return mezcla


def cuadrada(frecuencia, segundos, caida=6):
    t = tiempo(segundos)
    # Solo armónicos bajos, para que no chille
    onda = sum(np.sin(2 * np.pi * frecuencia * k * t) / k for k in (1, 3, 5, 7))
    return onda * np.exp(-t * caida) * np.minimum(t / 0.003, 1)


MADERA = [(1, 1, 9), (3.9, 0.35, 22), (9.2, 0.1, 45)]
METAL = [(1, 1, 5), (2.76, 0.5, 8), (5.4, 0.25, 13)]
CAMPANA = [(0.5, 0.4, 1.8), (1, 1, 2.4), (1.19, 0.5, 3), (2, 0.5, 4), (2.74, 0.3, 5), (4.1, 0.15, 8)]
CAJITA = [(1, 1, 5), (3, 0.25, 9), (6.3, 0.12, 16)]
PIANO = [(1, 1, 3.5), (2, 0.5, 4.5), (3, 0.28, 6), (4, 0.14, 8), (5, 0.07, 10)]
VIDRIO = [(1, 1, 4), (2.32, 0.6, 6), (4.25, 0.35, 9)]


def melodia(notas, paso, segundos, parciales):
    return secuencia([(i * paso, golpe(nota(n), segundos, parciales)) for i, n in enumerate(notas)])


def flauta():
    def soplo(n, segundos):
        t = tiempo(segundos)
        fase = 2 * np.pi * nota(n) * t + 0.12 * np.sin(2 * np.pi * 5.5 * t)
        borde = np.minimum(np.minimum(t / 0.05, (segundos - t) / 0.12), 1)
        aire = azar.normal(0, 0.012, len(t))
        return (np.sin(fase) + 0.22 * np.sin(2 * fase) + 0.06 * np.sin(3 * fase) + aire) * borde

    return secuencia([(0, soplo(79, 0.25)), (0.22, soplo(83, 0.25)), (0.44, soplo(86, 0.7))])


def grillo():
    t = tiempo(0.16)
    canto = np.sin(2 * np.pi * 4300 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 62 * t - np.pi / 2))
    canto *= np.sin(np.pi * t / 0.16)
    return secuencia([(0, canto), (0.24, canto), (0.7, canto), (0.94, canto)])


def pajarito():
    trino = barrido(2400, 3900, 0.09)
    return secuencia([(0, trino), (0.12, trino), (0.24, barrido(3900, 2300, 0.16)), (0.55, trino), (0.67, barrido(3000, 4200, 0.18))])


def tambor():
    def toque(fuerza):
        t = tiempo(0.45)
        cuerpo = np.sin(2 * np.pi * (95 * t - 6 * np.exp(-t * 28))) * np.exp(-t * 9)
        # El segundo parcial deja oírlo en parlantes pequeños
        piel = 0.55 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 20)
        return fuerza * (cuerpo + piel + 0.25 * azar.normal(0, 1, len(t)) * np.exp(-t * 90))

    return secuencia([(0, toque(1)), (0.2, toque(0.7)), (0.32, toque(0.7)), (0.5, toque(1))])


def magia():
    notas = [72, 76, 79, 84, 88, 91, 96, 100]
    return secuencia([(i * 0.055, golpe(nota(n), 0.9, CAJITA) * (0.6 + i * 0.05)) for i, n in enumerate(notas)])


def trompeta():
    def soplo(n, segundos):
        t = tiempo(segundos)
        vibrato = 0.25 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(t / 0.3, 1)
        fase = 2 * np.pi * nota(n) * t + vibrato
        # Los armónicos altos entran un poco después: así suena a metal soplado
        onda = sum(np.sin(k * fase) * k**-0.8 * np.minimum(t / (0.012 * k), 1) for k in range(1, 9))
        return onda * np.minimum(np.minimum(t / 0.015, (segundos - t) / 0.05), 1)

    return secuencia([(0, soplo(67, 0.13)), (0.15, soplo(67, 0.13)), (0.3, soplo(72, 0.2)), (0.52, soplo(76, 0.8))])


SONIDOS = {
    "gota": lambda: secuencia([(0, barrido(480, 1500, 0.09, 6, 2)), (0.17, barrido(620, 1900, 0.09, 6, 2))]),
    "campana": lambda: golpe(nota(76), 1.9, CAMPANA),
    "marimba": lambda: melodia([72, 76, 79], 0.13, 0.6, MADERA),
    "xilofono": lambda: melodia([84, 88, 91, 96], 0.09, 0.5, [(1, 1, 12), (3, 0.4, 20), (6, 0.15, 35)]),
    "arpa": lambda: secuencia([(i * 0.07, cuerda(nota(n), 1.3)) for i, n in enumerate([60, 64, 67, 72, 76])]),
    "moneda": lambda: secuencia([(0, cuadrada(nota(83), 0.08, 2)), (0.08, cuadrada(nota(88), 0.6, 6))]),
    "burbuja": lambda: secuencia([(i * 0.11, barrido(f, f * 2.1, 0.07, 4)) for i, f in enumerate([320, 430, 380, 560])]),
    "cristal": lambda: melodia([91, 98], 0.16, 1.2, VIDRIO),
    "guitarra": lambda: secuencia([(i * 0.028, cuerda(nota(n), 1.6, 0.6, 0.997)) for i, n in enumerate([52, 59, 64, 68, 71, 76])]),
    "piano": lambda: melodia([67, 72, 76], 0.15, 1.3, PIANO),
    "flauta": flauta,
    "cajita": lambda: melodia([88, 84, 86, 79, 84], 0.17, 0.9, CAJITA),
    "arcade": lambda: secuencia([(i * 0.075, cuadrada(nota(n), 0.12 if i < 5 else 0.4, 8)) for i, n in enumerate([72, 76, 79, 84, 79, 84])]),
    "laser": lambda: secuencia([(0, barrido(2200, 300, 0.18, 5, 0.5)), (0.2, barrido(2200, 300, 0.22, 5, 0.5))]),
    "grillo": grillo,
    "pajarito": pajarito,
    "tambor": tambor,
    "digital": lambda: secuencia([(i * 0.12, barrido(f, f, 0.07)) for i, f in enumerate([1320, 1320, 1760])]),
    "magia": magia,
    "gong": lambda: golpe(nota(50), 2.4, [(1, 1, 1.5), (1.48, 0.7, 1.9), (2.09, 0.6, 2.3), (2.95, 0.5, 3), (4.2, 0.35, 4)], 0.012),
    "trompeta": trompeta,
}


def guardar(nombre, onda):
    onda = onda * np.minimum(np.arange(len(onda))[::-1] / (HZ * 0.03), 1)
    onda = onda / np.abs(onda).max() * 0.85
    with wave.open(str(DESTINO / f"{nombre}.wav"), "wb") as archivo:
        archivo.setnchannels(1)
        archivo.setsampwidth(2)
        archivo.setframerate(HZ)
        archivo.writeframes((onda * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    DESTINO.mkdir(parents=True, exist_ok=True)
    for nombre, crear in SONIDOS.items():
        guardar(nombre, crear())
    print(f"{len(SONIDOS)} sonidos en {DESTINO}")
