#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) a partir da saída
REAL do ARA 805: o sprite vem de `./bin/ara805 exportar ppm` (com
contorno) e os números de `./bin/ara805 demo`. A cena é o bastidor de
bordado: aro de madeira com parafuso de latão, tecido xadrez, a
navezinha em ponto-cruz, meadas de linha e a agulha. No GIF a
navezinha balança e a chama pulsa, como nos 4 frames da animação."""
import math
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460
FD = "/usr/share/fonts/truetype/dejavu/"


def fonte(nome, tam):
    return ImageFont.truetype(FD + nome, tam)


SERIF = lambda t: fonte("DejaVuSerif.ttf", t)          # noqa: E731
SERIF_B = lambda t: fonte("DejaVuSerif-Bold.ttf", t)   # noqa: E731
SERIF_I = lambda t: fonte("DejaVuSerif-Italic.ttf", t)  # noqa: E731
MONO = lambda t: fonte("DejaVuSansMono.ttf", t)        # noqa: E731

FUNDO = (232, 220, 192)
TECIDO = (247, 239, 219)
MADEIRA = (150, 104, 58)
MADEIRA_ESCURA = (110, 72, 34)
TEXTO = (74, 50, 32)
MARROM = (122, 92, 61)


def ler_sprite():
    ppm = subprocess.run(
        [str(RAIZ / "bin" / "ara805"), "exportar", "ppm"],
        capture_output=True, text=True, check=True, cwd=RAIZ,
    ).stdout
    linhas = [l for l in ppm.splitlines() if not l.startswith("#")]
    assert linhas[0] == "P3"
    larg, alt = (int(v) for v in linhas[1].split())
    numeros = [int(v) for l in linhas[3:] for v in l.split()]
    pixels = []
    for y in range(alt):
        fileira = []
        for x in range(larg):
            i = (y * larg + x) * 3
            cor = tuple(numeros[i:i + 3])
            fileira.append(None if cor == (255, 255, 255) else cor)
        pixels.append(fileira)
    demo = subprocess.run(
        [str(RAIZ / "bin" / "ara805"), "demo"],
        capture_output=True, text=True, check=True, cwd=RAIZ,
    ).stdout
    contorno = int(re.search(r"Contorno automático #[0-9A-F]+: (\d+)", demo).group(1))
    paleta = re.search(r"^Paleta: (.+)$", demo, re.M).group(1).split()
    if len(paleta) != 6:
        sys.exit(f"demo inesperada: paleta com {len(paleta)} cores")
    return pixels, larg, alt, contorno, paleta


def rgb(hexcor):
    return tuple(int(hexcor[i:i + 2], 16) for i in (1, 3, 5))


def desenhar_sprite(d, pixels, ox, oy, celula, dy=0, chama_curta=False):
    alt = len(pixels)
    ultima_acesa = max(y for y in range(alt) if any(pixels[y]))
    for y, fileira in enumerate(pixels):
        if chama_curta and y == ultima_acesa:
            continue
        for x, cor in enumerate(fileira):
            if cor is None:
                continue
            px, py = ox + x * celula, oy + (y + dy) * celula
            d.rectangle([px, py, px + celula - 1, py + celula - 1], fill=cor)
            # o × do ponto-cruz
            m = max(2, celula // 5)
            sombra = tuple(max(0, c - 55) for c in cor)
            d.line([(px + m, py + m), (px + celula - m, py + celula - m)],
                   fill=sombra, width=max(1, celula // 7))
            d.line([(px + celula - m, py + m), (px + m, py + celula - m)],
                   fill=sombra, width=max(1, celula // 7))


def cena(pixels, larg, alt, contorno, paleta, dy=0, chama_curta=False):
    img = Image.new("RGB", (L, A), FUNDO)
    d = ImageDraw.Draw(img, "RGBA")
    # xadrez do fundo
    for x in range(0, L, 52):
        d.rectangle([x, 0, x + 26, A], fill=(122, 92, 61, 22))
    for y in range(0, A, 52):
        d.rectangle([0, y, L, y + 26], fill=(122, 92, 61, 22))

    # bastidor (esquerda)
    cx, cy, r = 238, 238, 196
    d.ellipse([cx - r + 8, cy - r + 14, cx + r + 8, cy + r + 14], fill=(74, 50, 32, 80))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=MADEIRA, outline=MADEIRA_ESCURA, width=4)
    d.ellipse([cx - r + 16, cy - r + 16, cx + r - 16, cy + r - 16],
              outline=(185, 138, 86), width=6)
    ri = r - 34
    d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=TECIDO)
    # xadrez do tecido dentro do aro
    mascara = Image.new("L", (L, A), 0)
    ImageDraw.Draw(mascara).ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=255)
    xadrez = Image.new("RGBA", (L, A), (0, 0, 0, 0))
    xd = ImageDraw.Draw(xadrez)
    for x in range(cx - ri, cx + ri, 26):
        xd.rectangle([x, cy - ri, x + 13, cy + ri], fill=(169, 124, 80, 42))
    for y in range(cy - ri, cy + ri, 26):
        xd.rectangle([cx - ri, y, cx + ri, y + 13], fill=(169, 124, 80, 42))
    img.paste(Image.composite(xadrez, Image.new("RGBA", (L, A), (0, 0, 0, 0)), mascara),
              (0, 0), Image.composite(xadrez, Image.new("RGBA", (L, A), (0, 0, 0, 0)), mascara))
    d = ImageDraw.Draw(img, "RGBA")
    # parafuso de latão
    d.ellipse([cx - 20, cy - r - 34, cx + 20, cy - r + 6], fill=(184, 145, 47),
              outline=(110, 85, 20), width=3)
    d.ellipse([cx - 12, cy - r - 28, cx + 2, cy - r - 14], fill=(240, 212, 138))
    d.rectangle([cx - 5, cy - r + 2, cx + 5, cy - r + 22], fill=(138, 106, 29))
    # navezinha bordada
    celula = 17
    ox = cx - larg * celula // 2
    oy = cy - alt * celula // 2
    d.rectangle([ox - 8, oy - 8, ox + larg * celula + 7, oy + alt * celula + 7],
                fill=(253, 248, 236, 190), outline=(169, 124, 80), width=2)
    desenhar_sprite(d, pixels, ox, oy, celula, dy=dy, chama_curta=chama_curta)
    # agulha com linha vermelha
    ax, ay = cx + ri - 84, cy + ri - 44
    d.line([(ax, ay), (ax + 108, ay - 64)], fill=(139, 152, 163), width=5)
    d.line([(ax, ay), (ax + 108, ay - 64)], fill=(215, 221, 227), width=2)
    d.ellipse([ax + 88, ay - 72, ax + 116, ay - 52], outline=(139, 152, 163), width=3)
    d.arc([ax + 96, ay - 96, ax + 168, ay - 30], start=200, end=520,
          fill=(179, 56, 49), width=4)

    # coluna da direita: título, meadas, frames
    tx = 486
    d.text((tx, 40), "ARA 805 · Pixel Art", font=SERIF_B(29), fill=TEXTO)
    d.text((tx, 78), "bastidor de bordado ponto-cruz", font=SERIF_I(16), fill=MARROM)
    d.text((tx, 108),
           f"navezinha {larg}×{alt} · contorno de {contorno} pontos",
           font=MONO(13.5), fill=TEXTO)
    # meadas
    for i, hexcor in enumerate(paleta):
        x = tx + i * 52
        cor = rgb(hexcor)
        d.rounded_rectangle([x, 140, x + 42, 226], 10, fill=cor,
                            outline=(74, 50, 32), width=2)
        d.rectangle([x + 4, 140, x + 13, 226], fill=(255, 255, 255, 60))
        d.rectangle([x + 30, 140, x + 42, 226], fill=(0, 0, 0, 40))
        d.rounded_rectangle([x + 6, 156, x + 36, 174], 3, fill=(233, 220, 188),
                            outline=(74, 50, 32), width=1)
        for fx in range(x + 5, x + 40, 6):
            d.line([(fx, 204), (fx, 222)], fill=(0, 0, 0, 60), width=2)
        d.text((x + 21, 232), hexcor, font=MONO(9), fill=MARROM, anchor="ma")
    # tira de frames da animação
    d.text((tx, 262), "animação — 4 frames", font=SERIF_B(17), fill=TEXTO)
    balanco = [0, -1, -1, 0]
    for i in range(4):
        x = tx + i * 80
        d.rectangle([x, 292, x + 68, 360], fill=(253, 248, 236),
                    outline=(169, 124, 80), width=2)
        desenhar_sprite(d, pixels, x + 2, 294, 4,
                        dy=balanco[i], chama_curta=(i % 2 == 1))
        d.text((x + 34, 366), f"frame {i + 1}", font=MONO(11), fill=MARROM, anchor="ma")
    d.text((tx, 402), "SVG · PPM · CSS box-shadow — tudo local",
           font=SERIF_I(14), fill=MARROM)
    d.text((tx, 426), "paletas: Game Boy · PICO-8 · CGA · Resurrect 64",
           font=MONO(11.5), fill=MARROM)
    return img


def main():
    pixels, larg, alt, contorno, paleta = ler_sprite()
    cena(pixels, larg, alt, contorno, paleta).save(RAIZ / "assets" / "print.png")
    # GIF: o ciclo de 4 frames da animação, repetido com pausa
    ciclo = [(0, False), (-1, True), (-1, False), (0, True)]
    quadros = [cena(pixels, larg, alt, contorno, paleta, dy=dy, chama_curta=curta)
               for dy, curta in ciclo]
    sequencia = quadros * 3
    sequencia[0].save(
        RAIZ / "assets" / "demo.gif", save_all=True,
        append_images=sequencia[1:], duration=260, loop=0,
    )
    print(f"print.png e demo.gif gerados (sprite {larg}×{alt} real da demo)")


if __name__ == "__main__":
    main()
