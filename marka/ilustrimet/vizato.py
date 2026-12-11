"""Flat illustrations in the style of the kit's house (assets/images/ilustrimi-shtepia.jpg): warm paper
sky, a petrol mountain with snow, olive hills with distant red roofs, a full tree with a dark petrol
trunk, and the petrol road along the bottom. Drawn at 2x and scaled down for smooth edges.
Usage: python -I marka/ilustrimet/vizato.py toka assets/images/ilustrimi-toka.jpg (needs Pillow)"""
import math
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

S = 2
W, H = 1200 * S, 800 * S

QIELLI = (242, 234, 223)
MALI = (47, 88, 102)
MALI_LARG = (120, 146, 148)
BORA = (226, 216, 200)
KODRA_LARG = (178, 178, 128)
KODRA1 = (160, 160, 106)
KODRA2 = (140, 144, 92)
KODRA3 = (120, 128, 78)
SHKURRE = (98, 108, 62)
SHKURRE_ERR = (80, 90, 52)
GJETHE = [(83, 91, 50), (104, 112, 64), (122, 124, 74), (146, 146, 92)]
TRUNGU = (33, 62, 68)
TULLA = (187, 112, 82)
TULLA_ERR = (160, 92, 66)
MURI = (232, 220, 198)
MURI_HIJE = (213, 199, 175)
PETROL = (41, 76, 82)
DRITARE = (228, 163, 81)
TOKA = (170, 136, 96)
TOKA_ERR = (148, 116, 80)
DRU = (112, 84, 58)
BARI = (128, 128, 76)
BARI_TUFE = (96, 104, 58)
BORDURA = (222, 205, 179)
RRUGA = (50, 88, 97)


def s(v):
    return v * S


def poli(d, pts, c):
    d.polygon([(s(x), s(y)) for x, y in pts], fill=c)


def rreth(d, x, y, r, c):
    d.ellipse([s(x - r), s(y - r), s(x + r), s(y + r)], fill=c)


def vije(y0, amp, faza, frek=1.0):
    return lambda x: y0 + amp * (math.sin(x / 1200 * math.pi * 2 * frek + faza) * 0.65 + math.sin(x / 1200 * math.pi * 4.7 * frek + faza * 1.7) * 0.35)


def kodra(d, f, c, deri=800):
    poli(d, [(0, deri)] + [(x, f(x)) for x in range(0, 1205, 5)] + [(1200, deri)], c)


def male(d, rng, dx=0):
    poli(d, [(760, 470), (880, 405), (960, 372), (1030, 360), (1110, 386), (1200, 410), (1200, 470)], MALI_LARG)
    # a broad mountain: x is spread around the peak (160, 330)
    zgj = lambda pts: [(160 + (x - 160) * 1.5 + dx, y) for x, y in pts]
    poli(d, zgj([(-60, 470), (40, 400), (110, 352), (160, 330), (205, 342), (270, 380), (350, 430), (420, 470)]), MALI)
    # a snow cap with a ragged lower edge, as on the welcome illustration
    poli(d, zgj([(116, 350), (160, 330), (205, 342), (226, 354), (212, 360), (198, 352), (186, 368), (172, 357), (158, 372), (146, 358), (132, 366), (124, 356)]), BORA)
    poli(d, zgj([(84, 376), (100, 366), (108, 372), (98, 384)]), BORA)
    poli(d, zgj([(232, 370), (246, 366), (256, 380), (242, 378)]), BORA)


def shtepi_larg(d, x, y, w):
    h = w * 0.55
    poli(d, [(x, y), (x + w, y), (x + w, y + h), (x, y + h)], MURI)
    poli(d, [(x - w * 0.08, y + 1), (x + w * 0.5, y - h * 0.55), (x + w * 1.08, y + 1)], TULLA)
    poli(d, [(x + w * 0.62, y + h * 0.3), (x + w * 0.8, y + h * 0.3), (x + w * 0.8, y + h * 0.65), (x + w * 0.62, y + h * 0.65)], PETROL)


def shkurre(d, x, y, r, rng, c=SHKURRE, c2=SHKURRE_ERR):
    for _ in range(5):
        rreth(d, x + rng.uniform(-r, r) * 0.9, y + rng.uniform(-r * 0.3, r * 0.2), rng.uniform(r * 0.5, r * 0.85), c2)
    for _ in range(4):
        rreth(d, x + rng.uniform(-r, r) * 0.7, y - r * 0.25 + rng.uniform(-r * 0.3, 0), rng.uniform(r * 0.4, r * 0.7), c)


def rresht_shkurresh(d, f, x0, x1, r, rng, hap=None):
    hap = hap or r * 1.3
    x = x0
    while x < x1:
        shkurre(d, x, f(x) + r * 0.2, r * rng.uniform(0.8, 1.15), rng)
        x += hap * rng.uniform(0.8, 1.3)


def peme(d, x, y, lart, gjer, rng):
    """A walnut-like tree: a dark trunk with branches, a crown of lobed leaf clusters in three tones."""
    cy = y - lart * 0.62
    poli(d, [(x - 16, y), (x - 9, y - lart * 0.5), (x + 9, y - lart * 0.5), (x + 17, y)], TRUNGU)
    degët = [(-0.95, 0.55), (-0.5, 0.7), (0.05, 0.8), (0.55, 0.68), (0.95, 0.5)]
    for ang, l in degët:
        x2 = x + math.sin(ang) * gjer * 0.42
        y2 = y - lart * 0.45 - math.cos(ang) * lart * 0.42 * l
        d.line([(s(x), s(y - lart * 0.42)), (s(x2), s(y2))], fill=TRUNGU, width=int(s(8 - abs(ang) * 3)))
    grupet = []
    rx, ry = gjer * 0.5, lart * 0.27
    # a solid shadow body first, so the crown has no holes
    for _ in range(14):
        a = rng.uniform(0, math.pi * 2)
        rreth(d, x + math.cos(a) * rx * 0.45, cy + math.sin(a) * ry * 0.4 + 10, rng.uniform(rx * 0.25, rx * 0.33), GJETHE[0])
    for _ in range(46):
        a = rng.uniform(0, math.pi * 2)
        rr = rng.uniform(0, 1) ** 0.5
        grupet.append((x + math.cos(a) * rx * rr, cy + math.sin(a) * ry * rr, rng.uniform(24, 36)))
    grupet.sort(key=lambda g: g[1])
    for gx, gy, r in grupet:  # shadow layer
        for _ in range(5):
            rreth(d, gx + rng.uniform(-r, r) * 0.6, gy + rng.uniform(-r, r) * 0.4 + 6, r * rng.uniform(0.45, 0.6), GJETHE[0])
    for gx, gy, r in grupet:  # main tone
        for _ in range(5):
            rreth(d, gx + rng.uniform(-r, r) * 0.55, gy + rng.uniform(-r, r) * 0.35, r * rng.uniform(0.4, 0.55), GJETHE[1])
    for gx, gy, r in grupet:  # light from the top left
        for _ in range(2):
            rreth(d, gx - r * 0.25 + rng.uniform(-r, r) * 0.3, gy - r * 0.3 + rng.uniform(-r, r) * 0.2, r * rng.uniform(0.3, 0.42), GJETHE[2])
    for gx, gy, r in grupet[:8]:
        rreth(d, gx - r * 0.35, gy - r * 0.4, r * 0.22, GJETHE[3])
    # a few branches showing through the crown
    for ang in (-0.6, 0.15, 0.7):
        d.line([(s(x), s(cy + 40)), (s(x + math.sin(ang) * gjer * 0.28), s(cy - 6))], fill=TRUNGU, width=s(4))


def tufe(d, x, y, rng, h=16, c=BARI_TUFE):
    for k in range(4):
        dx = rng.uniform(-6, 6)
        d.line([(s(x + dx), s(y)), (s(x + dx + rng.uniform(-6, 6)), s(y - h * rng.uniform(0.6, 1.1)))], fill=c, width=s(2))


def rruga(d, rng):
    # grass verge with tufts, a light curb and the petrol road, like the welcome illustration
    poli(d, [(0, 708), (1200, 730), (1200, 800), (0, 800)], BORDURA)
    poli(d, [(0, 720), (1200, 742), (1200, 800), (0, 800)], RRUGA)
    for x in range(10, 1200, 26):
        tufe(d, x + rng.uniform(-8, 8), 708 + x * 22 / 1200, rng, 14)


def toka(d, rng):
    male(d, rng, 330)
    f0 = vije(448, 14, 0.3)
    kodra(d, f0, KODRA_LARG)
    for (x, w) in ((560, 30), (600, 26), (930, 30), (972, 26)):
        shtepi_larg(d, x, f0(x) + 4, w)
    rresht_shkurresh(d, f0, 180, 900, 10, rng, 26)
    f1 = vije(492, 16, 1.9, 0.8)
    kodra(d, f1, KODRA1)
    rresht_shkurresh(d, f1, 0, 1200, 14, rng, 30)
    f2 = vije(540, 10, 3.0, 0.6)
    kodra(d, f2, KODRA2)

    # the plot: a field rising gently to the right, ploughed rows following the slope
    top = lambda x: 548 - (x - 330) * 0.055
    bot = 668
    xs = list(range(330, 1201, 6))
    poli(d, [(x, top(x)) for x in xs] + [(1200, top(1200)), (1200, bot), (250, bot)], TOKA)
    for i in range(1, 15):
        t = i / 15
        pts = []
        for x in range(250, 1201, 8):
            xl = 330 + (x - 250) * (870 / 950)
            yt = top(xl)
            pts.append((s(x), s(yt + (bot - yt) * t)))
        d.line(pts, fill=TOKA_ERR, width=s(3))
    # a green neighbouring plot on the left, divided by a grass strip
    poli(d, [(0, 560), (330, 548), (250, bot), (0, bot)], KODRA3)
    for i in range(1, 7):
        t = i / 7
        d.line([(s(0), s(560 + (bot - 560) * t)), (s(330 - 80 * t), s(548 + (bot - 548) * t))], fill=(108, 116, 70), width=s(3))
    poli(d, [(0, bot), (1200, bot), (1200, 800), (0, 800)], BARI)

    # boundary stones at the far corners, white with a petrol top
    for (x, y) in ((340, top(340) + 4), (1150, top(1150) + 4)):
        d.rounded_rectangle([s(x - 8), s(y - 20), s(x + 8), s(y)], radius=s(4), fill=MURI)
        d.rectangle([s(x - 8), s(y - 20), s(x + 8), s(y - 14)], fill=PETROL)

    # the fence along the front, with a petrol gate
    y_f = 690
    porta = (640, 760)
    postet = [x for x in range(250, 1200, 48) if not (porta[0] - 10 < x < porta[1] + 10)] + [porta[0] - 8, porta[1] + 8]
    for k in (0.35, 0.72):
        for a, b in ((250, porta[0] - 8), (porta[1] + 8, 1200)):
            d.line([(s(a), s(y_f - 46 * k)), (s(b), s(y_f - 46 * k))], fill=PETROL, width=s(2))
    for x in sorted(postet):
        poli(d, [(x - 5, y_f), (x - 5, y_f - 46), (x, y_f - 52), (x + 5, y_f - 46), (x + 5, y_f)], DRU)
    # gate: two leaves with bars and a gentle arch
    for (a, b) in ((porta[0], (porta[0] + porta[1]) / 2 - 2), ((porta[0] + porta[1]) / 2 + 2, porta[1])):
        harku = lambda x: y_f - 50 - 8 * math.sin((x - porta[0]) / (porta[1] - porta[0]) * math.pi)
        d.line([(s(a), s(y_f - 4)), (s(b), s(y_f - 4))], fill=PETROL, width=s(4))
        d.line([(s(x), s(harku(x))) for x in range(int(a), int(b) + 1, 2)], fill=PETROL, width=s(4))
        x = a
        while x <= b:
            d.line([(s(x), s(y_f - 4)), (s(x), s(harku(x)))], fill=PETROL, width=s(3))
            x += 9
    for x in (porta[0] - 8, porta[1] + 8):
        d.rectangle([s(x - 7), s(y_f - 60), s(x + 7), s(y_f)], fill=MURI_HIJE)
        d.rectangle([s(x - 9), s(y_f - 64), s(x + 9), s(y_f - 58)], fill=MURI)

    # a walnut tree at the left, bushes along the fence
    peme(d, 175, 700, 560, 380, rng)
    for x in (300, 520, 880, 1060):
        shkurre(d, x, 696, 20, rng)
    for x in range(260, 1200, 34):
        tufe(d, x + rng.uniform(-8, 8), 698, rng, 12)
    rruga(d, rng)


def letra(img):
    # a soft paper grain, like the kit's illustration
    zhurma = Image.effect_noise((W // 3, H // 3), 22).resize((W, H)).filter(ImageFilter.GaussianBlur(1.2))
    return Image.blend(img, Image.merge("RGB", (zhurma, zhurma, zhurma)), 0.035)


def main():
    lloji, dalja = sys.argv[1], sys.argv[2]
    rng = random.Random(11)
    img = Image.new("RGB", (W, H), QIELLI)
    d = ImageDraw.Draw(img)
    {"toka": toka}[lloji](d, rng)
    img = letra(img).resize((1200, 800), Image.LANCZOS)
    img.save(dalja, "JPEG", quality=86, optimize=True, progressive=True)


if __name__ == "__main__":
    main()
