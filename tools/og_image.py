"""Gera public/og-image.jpg (1200x630), a imagem que aparece quando o link do app é compartilhado."""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FOTO, FONTE, SAIDA = sys.argv[1], sys.argv[2], sys.argv[3]
W, H = 1200, 630
VERDE, VERDE2, VERM = (23, 112, 58), (15, 79, 40), (200, 32, 47)

bg = Image.open(FOTO).convert('RGB')
r = 1400 / bg.width
bg = bg.resize((1400, int(bg.height * r)))
bg = bg.crop((200, 60, 200 + W, 60 + H))

grad = Image.new('L', (W, 1))
for i in range(W):
    grad.putpixel((i, 0), int(245 - 175 * min(1, max(0, (i - 380) / 700))))
img = Image.composite(Image.new('RGB', (W, H), VERDE2), bg, grad.resize((W, H)))
d = ImageDraw.Draw(img)


def font(sz, peso='Bold'):
    f = ImageFont.truetype(FONTE, sz)
    try:
        f.set_variation_by_name(peso)
    except Exception:
        pass
    return f


def q(a, b, c, t):
    return (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c


def escudo(cx, cy, s):
    def pts(m):
        p = []
        for i in range(11):
            t = i / 10
            p.append((q(8 + m, 100, 192 - m, t), q(14 + m, -8 + m * 1.6, 14 + m, t)))
        p.append((192 - m, 122))
        for i in range(15):
            t = i / 14
            p.append((q(192 - m, 192 - m, 100, t), q(122, 198 - m * .6, 230 - m * 1.1, t)))
        for i in range(15):
            t = i / 14
            p.append((q(100, 8 + m, 8 + m, t), q(230 - m * 1.1, 198 - m * .6, 122, t)))
        return [(cx + (a - 100) * s, cy + (b - 115) * s) for a, b in p]

    sombra = Image.new('L', img.size, 0)
    ImageDraw.Draw(sombra).polygon(pts(0), fill=140)
    img.paste((0, 0, 0), (10, 14), sombra.filter(ImageFilter.GaussianBlur(14)))
    d.polygon(pts(0), fill=(255, 255, 255))
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).polygon(pts(14), fill=255)
    lay = Image.new('RGB', img.size, VERM)
    ld = ImageDraw.Draw(lay)
    for xx in (48, 90, 132):
        ld.rectangle([cx + (xx - 100) * s, cy - 130 * s, cx + (xx - 80) * s, cy + 130 * s], fill=VERDE)
    img.paste(lay, (0, 0), mask)
    for txt, yy, sz in (("CENTENÁRIO", 92, 27), ("F.C.", 132, 32), ("16/02/1964", 160, 15)):
        f = font(int(sz * s))
        w = d.textlength(txt, font=f)
        d.text((cx - w / 2, cy + (yy - 115) * s - sz * s * .75), txt, font=f, fill=(255, 255, 255),
               stroke_width=max(2, int(1.6 * s)), stroke_fill=(90, 13, 20))


if len(sys.argv) > 4:  # escudo com águia (PNG transparente)
    ag = Image.open(sys.argv[4]).convert('RGBA'); ag = ag.crop(ag.getbbox())
    k = 360 / ag.height; ag = ag.resize((int(ag.width * k), 360), Image.LANCZOS)
    sh = Image.new('L', img.size, 0); sh.paste(ag.split()[3], (190 - ag.width // 2 + 8, 128))
    img.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(12)))
    img.paste(ag, (190 - ag.width // 2, 118), ag)
else:
    escudo(190, 300, 1.55)
d.text((390, 190), "FAMÍLIA", font=font(92), fill=(255, 255, 255))
d.text((390, 290), "CENTENÁRIO", font=font(92), fill=(255, 255, 255))
d.text((394, 412), "App dos jogadores · desde 1964", font=font(34, 'Regular'), fill=(226, 240, 230))
d.rectangle([0, H - 16, W / 3, H], fill=VERM)
d.rectangle([W / 3, H - 16, 2 * W / 3, H], fill=(255, 255, 255))
d.rectangle([2 * W / 3, H - 16, W, H], fill=VERDE)
img.save(SAIDA, quality=86)
print(SAIDA, img.size)
