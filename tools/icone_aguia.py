"""Gera os ícones do app a partir de um PNG do escudo com fundo transparente.
Uso: python3 tools/icone_aguia.py tools/escudo-aguia.png public/icons
Quando chegar o arquivo original em alta da Criare Sports, troque tools/escudo-aguia.png e rode de novo."""
import sys, os
from PIL import Image, ImageDraw, ImageFilter

ORIGEM, PASTA = sys.argv[1], sys.argv[2]
os.makedirs(PASTA, exist_ok=True)
esc = Image.open(ORIGEM).convert('RGBA')
esc = esc.crop(esc.getbbox())


def icone(tam, escala):
    S = 1024
    img = Image.new('RGB', (S, S), (15, 79, 40))
    luz = Image.new('L', (S, S), 0)
    ImageDraw.Draw(luz).ellipse([S * .05, -S * .25, S * .95, S * .7], fill=90)
    img.paste((45, 140, 80), (0, 0), luz.filter(ImageFilter.GaussianBlur(S / 7)))
    k = S * escala / max(esc.size)
    e = esc.resize((int(esc.width * k), int(esc.height * k)), Image.LANCZOS)
    pos = ((S - e.width) // 2, (S - e.height) // 2)
    sombra = Image.new('L', (S, S), 0)
    sombra.paste(e.split()[3].point(lambda v: int(v * .5)), (pos[0], pos[1] + int(S * .02)))
    img.paste((0, 0, 0), (0, 0), sombra.filter(ImageFilter.GaussianBlur(S / 50)))
    img.paste(e, pos, e)
    return img.resize((tam, tam), Image.LANCZOS)


icone(192, .9).save(f'{PASTA}/icon-192.png')
icone(512, .9).save(f'{PASTA}/icon-512.png')
icone(512, .72).save(f'{PASTA}/maskable-512.png')
icone(180, .88).save(f'{PASTA}/apple-touch-icon.png')
icone(64, .95).save(f'{PASTA}/favicon.png')
print('ícones gerados em', PASTA)
