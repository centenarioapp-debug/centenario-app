"""Gera os ícones do app em public/icons: escudo listrado com CFC e 1964 sobre verde."""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONTE, PASTA = sys.argv[1], sys.argv[2]
os.makedirs(PASTA, exist_ok=True)
VERDE, VERDE2, VERM, BORDA = (23, 112, 58), (15, 79, 40), (200, 32, 47), (90, 13, 20)


def q(a, b, c, t):
    return (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c


def contorno(m, cx, cy, s):
    p = []
    for i in range(21):
        t = i / 20
        p.append((q(8 + m, 100, 192 - m, t), q(14 + m, -8 + m * 1.6, 14 + m, t)))
    p.append((192 - m, 122))
    for i in range(25):
        t = i / 24
        p.append((q(192 - m, 192 - m, 100, t), q(122, 198 - m * .6, 230 - m * 1.1, t)))
    for i in range(25):
        t = i / 24
        p.append((q(100, 8 + m, 8 + m, t), q(230 - m * 1.1, 198 - m * .6, 122, t)))
    return [(cx + (a - 100) * s, cy + (b - 115) * s) for a, b in p]


def fonte(px, peso='Bold'):
    f = ImageFont.truetype(FONTE, px)
    try:
        f.set_variation_by_name(peso)
    except Exception:
        pass
    return f


def icone(tam, escala):
    S = tam * 4  # desenha grande e reduz (bordas lisas)
    img = Image.new('RGB', (S, S), VERDE2)
    d = ImageDraw.Draw(img)
    # luz suave no fundo
    luz = Image.new('L', (S, S), 0)
    ImageDraw.Draw(luz).ellipse([S * .1, -S * .2, S * .9, S * .6], fill=60)
    img.paste((40, 130, 75), (0, 0), luz.filter(ImageFilter.GaussianBlur(S / 8)))
    s = S * escala / 230
    cx, cy = S / 2, S / 2 + S * .01
    # sombra
    sombra = Image.new('L', (S, S), 0)
    ImageDraw.Draw(sombra).polygon(contorno(0, cx, cy + S * .02, s), fill=120)
    img.paste((0, 0, 0), (0, 0), sombra.filter(ImageFilter.GaussianBlur(S / 40)))
    d.polygon(contorno(0, cx, cy, s), fill=(255, 255, 255))
    # listras verticais vermelho/verde (7 faixas)
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(contorno(13, cx, cy, s), fill=255)
    lay = Image.new('RGB', (S, S), VERM)
    ld = ImageDraw.Draw(lay)
    x0, x1 = cx - 79 * s, cx + 79 * s
    w = (x1 - x0) / 7
    for i in range(1, 7, 2):
        ld.rectangle([x0 + i * w, 0, x0 + (i + 1) * w, S], fill=VERDE)
    img.paste(lay, (0, 0), mask)
    # texto
    f1 = fonte(int(64 * s))
    txt = 'CFC'
    tw = d.textlength(txt, font=f1)
    d.text((cx - tw / 2, cy - 62 * s), txt, font=f1, fill=(255, 255, 255), stroke_width=int(4 * s), stroke_fill=BORDA)
    f2 = fonte(int(22 * s))
    tw = d.textlength('1964', font=f2)
    d.text((cx - tw / 2, cy + 32 * s), '1964', font=f2, fill=(255, 255, 255), stroke_width=int(3 * s), stroke_fill=BORDA)
    return img.resize((tam, tam), Image.LANCZOS)


icone(192, .84).save(f'{PASTA}/icon-192.png')
icone(512, .84).save(f'{PASTA}/icon-512.png')
icone(512, .64).save(f'{PASTA}/maskable-512.png')   # Android corta em círculo: escudo menor
icone(180, .82).save(f'{PASTA}/apple-touch-icon.png')
icone(64, .9).save(f'{PASTA}/favicon.png')

# Folha para conferir
prev = Image.new('RGB', (1000, 330), (238, 242, 239))
pd = ImageDraw.Draw(prev)
x = 30
for tam, arq in ((240, 'icon-512.png'), (180, 'apple-touch-icon.png'), (120, 'icon-192.png'), (60, 'icon-192.png')):
    ic = Image.open(f'{PASTA}/{arq}').resize((tam, tam), Image.LANCZOS)
    m = Image.new('L', (tam, tam), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, tam, tam], radius=int(tam * .22), fill=255)
    prev.paste(ic, (x, 30 + (240 - tam)), m)
    pd.text((x, 290), f'{tam}px', fill=(80, 90, 85))
    x += tam + 40
mk = Image.open(f'{PASTA}/maskable-512.png').resize((180, 180), Image.LANCZOS)
m = Image.new('L', (180, 180), 0); ImageDraw.Draw(m).ellipse([0, 0, 180, 180], fill=255)
prev.paste(mk, (x, 90), m)
pd.text((x, 290), 'Android (redondo)', fill=(80, 90, 85))
prev.save(sys.argv[3] if len(sys.argv) > 3 else '/tmp/icones-previa.png')
print('ok')
