"""Flat illustrations in the style of the kit's house (assets/images/ilustrimi-shtepia.jpg): warm paper
sky, a petrol mountain with snow, olive hills with distant red roofs, a full tree with a dark petrol
trunk, and the petrol road along the bottom. Drawn at 2x and scaled down for smooth edges.
Usage: python -I marka/ilustrimet/vizato.py <toka|prindert|dimri|stuhia|paketa> assets/images/ilustrimi-<lloji>.jpg
(needs Pillow)"""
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
    cy = y - lart * 0.6
    poli(d, [(x - 16, y), (x - 9, y - lart * 0.55), (x + 9, y - lart * 0.55), (x + 17, y)], TRUNGU)
    degët = [(-0.95, 0.35), (-0.5, 0.45), (0.05, 0.5), (0.55, 0.45), (0.95, 0.35)]
    for ang, l in degët:  # short, so the crown drawn next covers them
        x2 = x + math.sin(ang) * gjer * 0.22
        y2 = y - lart * 0.45 - math.cos(ang) * lart * 0.3 * l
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


# ---- More scenes (11 Dec 2026, Claude for Flutura, #29): parents, winter, storm, monthly package.
# The same palette and layout as `toka`: mountain, hills with red roofs, the subject in the middle,
# the petrol road at the bottom. People only as small figures from a distance, never faces.

BORA_E_BARDHE = (246, 243, 237)
BORA_HIJE = (218, 222, 222)
LEKURA = (222, 188, 156)
FLOKE_BARDHE = (236, 232, 226)
RE = (126, 136, 140)
RE_ERR = (98, 108, 114)
SHI = (150, 166, 172)
LULE = (226, 160, 150)


def sfondi(d, rng, dimer=False, stuhi=False):
    male(d, rng, 330)
    f0 = vije(448, 14, 0.3)
    kodra(d, f0, (224, 229, 229) if dimer else KODRA_LARG)
    for (x, w) in ((560, 30), (600, 26), (930, 30), (972, 26)):
        shtepi_larg(d, x, f0(x) + 4, w)
        if dimer:
            poli(d, [(x - w * 0.08, f0(x) + 5), (x + w * 0.5, f0(x) + 4 - w * 0.3), (x + w * 1.08, f0(x) + 5)], BORA_E_BARDHE)
    if not dimer:
        rresht_shkurresh(d, f0, 180, 900, 10, rng, 26)
    f1 = vije(492, 16, 1.9, 0.8)
    kodra(d, f1, BORA_E_BARDHE if dimer else KODRA1)
    if not dimer:
        rresht_shkurresh(d, f1, 0, 1200, 14, rng, 30)
    f2 = vije(552, 10, 3.0, 0.6)
    kodra(d, f2, (236, 237, 234) if dimer else (KODRA2 if not stuhi else KODRA3))
    poli(d, [(0, 600), (1200, 600), (1200, 800), (0, 800)], BORA_E_BARDHE if dimer else BARI)


def shtepia(d, x, baza, w, h, bora=False, tymi=False, drita=(1,)):
    """A two-storey Kosovo house: light walls, a red hipped roof, petrol windows, one warm window."""
    poli(d, [(x, baza - h), (x + w, baza - h), (x + w, baza), (x, baza)], MURI)
    poli(d, [(x + w * 0.72, baza - h), (x + w, baza - h), (x + w, baza), (x + w * 0.72, baza)], TULLA)
    for i in range(int(h // 14)):
        yy = baza - h + 7 + i * 14
        d.line([(s(x + w * 0.72), s(yy)), (s(x + w), s(yy))], fill=TULLA_ERR, width=s(1))
    oxhaku = x + w * 0.66
    poli(d, [(oxhaku, baza - h - h * 0.42), (oxhaku + 18, baza - h - h * 0.42), (oxhaku + 18, baza - h - h * 0.1), (oxhaku, baza - h - h * 0.1)], PETROL)
    catia = [(x - w * 0.07, baza - h + 4), (x + w * 0.2, baza - h - h * 0.34), (x + w * 0.8, baza - h - h * 0.34), (x + w * 1.07, baza - h + 4)]
    poli(d, catia, TULLA)
    d.line([(s(catia[0][0]), s(catia[0][1])), (s(catia[3][0]), s(catia[3][1]))], fill=TULLA_ERR, width=s(5))
    if bora:
        poli(d, [(x + w * 0.0, baza - h - h * 0.08), (x + w * 0.2, baza - h - h * 0.36), (x + w * 0.8, baza - h - h * 0.36), (x + w * 1.0, baza - h - h * 0.08), (x + w * 0.86, baza - h - h * 0.12), (x + w * 0.7, baza - h - h * 0.06), (x + w * 0.5, baza - h - h * 0.13), (x + w * 0.3, baza - h - h * 0.07), (x + w * 0.14, baza - h - h * 0.12)], BORA_E_BARDHE)
        poli(d, [(oxhaku - 2, baza - h - h * 0.42), (oxhaku + 20, baza - h - h * 0.42), (oxhaku + 20, baza - h - h * 0.38), (oxhaku - 2, baza - h - h * 0.38)], BORA_E_BARDHE)
    if tymi:
        for k in range(6):
            rreth(d, oxhaku + 9 + k * 9 + math.sin(k) * 6, baza - h - h * 0.48 - k * 22, 9 + k * 3, (206, 204, 198))
    ww, wh = w * 0.13, h * 0.22
    nr = 0
    for rr, yy in enumerate((baza - h + h * 0.16, baza - h * 0.44)):
        for xx in (x + w * 0.08, x + w * 0.3, x + w * 0.52, x + w * 0.79):
            if rr == 1 and xx == x + w * 0.3:
                continue  # the door goes here
            poli(d, [(xx, yy), (xx + ww, yy), (xx + ww, yy + wh), (xx, yy + wh)], DRITARE if nr in drita else PETROL)
            d.line([(s(xx + ww / 2), s(yy)), (s(xx + ww / 2), s(yy + wh))], fill=MURI, width=s(2))
            nr += 1
    dx = x + w * 0.3
    poli(d, [(dx, baza - h * 0.46), (dx + ww, baza - h * 0.46), (dx + ww, baza), (dx, baza)], PETROL)
    rreth(d, dx + ww * 0.8, baza - h * 0.22, 2.5, DRITARE)
    # a balcony on the first floor
    by = baza - h * 0.5
    d.line([(s(x + w * 0.04), s(by)), (s(x + w * 0.68), s(by))], fill=PETROL, width=s(4))
    d.line([(s(x + w * 0.04), s(by - 26)), (s(x + w * 0.68), s(by - 26))], fill=PETROL, width=s(3))
    for xx in range(int(x + w * 0.04), int(x + w * 0.68) + 1, 9):
        d.line([(s(xx), s(by)), (s(xx), s(by - 26))], fill=PETROL, width=s(2))


def muri_oborrit(d, y, lart=40, porta=(560, 690), bora=False):
    for (a, b) in ((0, porta[0]), (porta[1], 1200)):
        poli(d, [(a, y - lart), (b, y - lart), (b, y), (a, y)], (214, 196, 170))
        poli(d, [(a - 3, y - lart - 8), (b + 3, y - lart - 8), (b + 3, y - lart), (a - 3, y - lart)], BORA_E_BARDHE if bora else MURI)
    for xx in (porta[0] - 10, porta[1] + 10):
        poli(d, [(xx - 9, y - lart - 22), (xx + 9, y - lart - 22), (xx + 9, y), (xx - 9, y)], MURI_HIJE)
        poli(d, [(xx - 12, y - lart - 28), (xx + 12, y - lart - 28), (xx + 12, y - lart - 21), (xx - 12, y - lart - 21)], BORA_E_BARDHE if bora else MURI)
    for (a, b) in ((porta[0], (porta[0] + porta[1]) / 2 - 2), ((porta[0] + porta[1]) / 2 + 2, porta[1])):
        d.line([(s(a), s(y - 3)), (s(b), s(y - 3))], fill=PETROL, width=s(4))
        d.line([(s(a), s(y - lart - 18)), (s(b), s(y - lart - 18))], fill=PETROL, width=s(4))
        xx = a
        while xx <= b:
            d.line([(s(xx), s(y - 3)), (s(xx), s(y - lart - 18))], fill=PETROL, width=s(3))
            xx += 9


def plaku(d, x, y, xhaketa, floket=FLOKE_BARDHE, shami=False):
    """A seated older person seen from a distance: no face, only shapes."""
    d.rounded_rectangle([s(x - 13), s(y - 50), s(x + 13), s(y - 12)], radius=s(9), fill=xhaketa)
    poli(d, [(x - 12, y - 14), (x + 22, y - 14), (x + 22, y - 4), (x - 12, y - 4)], PETROL)
    poli(d, [(x + 16, y - 6), (x + 22, y - 6), (x + 22, y + 14), (x + 16, y + 14)], PETROL)
    rreth(d, x, y - 62, 11, LEKURA)
    if shami:
        d.pieslice([s(x - 13), s(y - 76), s(x + 13), s(y - 50)], 180, 360, fill=floket)
        poli(d, [(x - 13, y - 63), (x - 8, y - 63), (x - 10, y - 50), (x - 15, y - 52)], floket)
    else:
        d.pieslice([s(x - 12), s(y - 75), s(x + 12), s(y - 55)], 180, 360, fill=floket)


def stoli(d, x, y, gjer=110):
    d.line([(s(x), s(y - 30)), (s(x + gjer), s(y - 30))], fill=DRU, width=s(6))
    d.line([(s(x), s(y - 58)), (s(x + gjer), s(y - 58))], fill=DRU, width=s(5))
    d.line([(s(x), s(y - 46)), (s(x + gjer), s(y - 46))], fill=DRU, width=s(5))
    for xx in (x + 8, x + gjer - 8):
        d.line([(s(xx), s(y - 30)), (s(xx), s(y))], fill=TRUNGU, width=s(4))


def peme_e_zhveshur(d, x, y, lart, rng, bora=False):
    def dega(x0, y0, gjat, kendi, trash, niv):
        x1 = x0 + math.sin(kendi) * gjat
        y1 = y0 - math.cos(kendi) * gjat
        d.line([(s(x0), s(y0)), (s(x1), s(y1))], fill=TRUNGU, width=max(2, int(s(trash))))
        if bora and 1 <= niv <= 3 and 0.35 < abs(kendi) < 1.3:
            d.line([(s(x0), s(y0 - trash * 0.6)), (s(x1), s(y1 - trash * 0.6))], fill=BORA_E_BARDHE, width=max(2, int(s(trash * 0.45))))
        if niv < 5:
            for dk in (-0.45, 0.4):
                dega(x1, y1, gjat * rng.uniform(0.62, 0.76), kendi + dk + rng.uniform(-0.15, 0.15), trash * 0.66, niv + 1)
    poli(d, [(x - 14, y), (x - 8, y - lart * 0.35), (x + 8, y - lart * 0.35), (x + 15, y)], TRUNGU)
    poli(d, [(x - 8, y - lart * 0.35), (x - 4, y - lart * 0.5), (x + 4, y - lart * 0.5), (x + 8, y - lart * 0.35)], TRUNGU)
    for kendi in (-0.55, 0.05, 0.6):
        dega(x, y - lart * 0.48, lart * 0.2, kendi, 8, 1)


def bora_qe_bie(d, rng, sa=160):
    for _ in range(sa):
        rreth(d, rng.uniform(0, 1200), rng.uniform(0, 700), rng.uniform(2, 4.5), BORA_E_BARDHE)


def prindert(d, rng):
    sfondi(d, rng)
    shtepia(d, 600, 640, 440, 210, drita=(1, 4))
    peme(d, 330, 690, 470, 330, rng)
    # flowers in pots by the door
    for xx in (700, 760):
        poli(d, [(xx, 640), (xx + 22, 640), (xx + 18, 620), (xx + 4, 620)], TULLA)
        for k in range(5):
            rreth(d, xx + 4 + k * 3.5, 612 - (k % 2) * 6, 5, LULE)
    # the two parents on a bench under the tree, the client's reason to ask
    stoli(d, 360, 668, 120)
    plaku(d, 392, 640, (120, 84, 70), shami=True)
    plaku(d, 452, 640, PETROL)
    muri_oborrit(d, 706, lart=34, porta=(820, 950))
    for xx in (120, 560, 1100):
        shkurre(d, xx, 668, 22, rng)
    rruga(d, rng)


def dimri(d, rng):
    sfondi(d, rng, dimer=True)
    shtepia(d, 560, 640, 460, 210, bora=True, tymi=True, drita=(0, 3, 5))
    peme_e_zhveshur(d, 250, 700, 520, rng, bora=True)
    muri_oborrit(d, 706, lart=50, porta=(820, 950), bora=True)
    poli(d, [(0, 708), (1200, 730), (1200, 800), (0, 800)], BORA_E_BARDHE)
    poli(d, [(0, 724), (1200, 746), (1200, 800), (0, 800)], RRUGA)
    bora_qe_bie(d, rng)


def stuhia(d, rng):
    sfondi(d, rng, stuhi=True)
    shtepia(d, 600, 640, 440, 210, drita=())
    peme(d, 300, 690, 500, 340, rng)
    # a broken branch lying over the wall, the thing the Miku checks after a storm
    muri_oborrit(d, 706, lart=50, porta=(820, 950))
    d.line([(s(420), s(598)), (s(640), s(676))], fill=TRUNGU, width=s(10))
    d.line([(s(530), s(636)), (s(560), s(606))], fill=TRUNGU, width=s(5))
    for k in range(9):
        shkurre(d, 560 + k * 12, 660 + k * 3, 14, rng, GJETHE[1], GJETHE[0])
    rruga(d, rng)
    for k in range(6):  # puddles on the road
        x = rng.uniform(80, 1100)
        d.ellipse([s(x - 40), s(760 + k % 3 * 8), s(x + 40), s(770 + k % 3 * 8)], fill=(74, 112, 120))


def qielli_me_re(img, rng):
    """Darken the sky and add low clouds and rain on top of a finished scene."""
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([0, 0, W, s(470)], fill=(90, 104, 110, 70))
    for _ in range(60):
        x, y = rng.uniform(-50, 1250), rng.uniform(10, 170)
        rreth(d, x, y, rng.uniform(40, 80), RE_ERR + (255,) if y < 90 else RE + (255,))
    for _ in range(420):
        x, y = rng.uniform(-100, 1200), rng.uniform(80, 760)
        d.line([(s(x), s(y)), (s(x + 10), s(y + 30))], fill=SHI + (150,), width=s(1))


def paketa(d, rng):
    sfondi(d, rng)
    shtepia(d, 600, 640, 440, 210, drita=(2,))
    peme(d, 300, 690, 480, 330, rng)
    for _ in range(40):  # a tree in blossom: the house looked after in every season
        rreth(d, 300 + rng.uniform(-150, 150), 690 - 480 * 0.6 + rng.uniform(-110, 110), rng.uniform(4, 7), LULE)
    muri_oborrit(d, 706, lart=50, porta=(820, 950))
    # a calendar card on the wall right of the gate: two marked days, a visit every two weeks
    x, y = 1010, 600
    d.rounded_rectangle([s(x), s(y), s(x + 104), s(y + 96)], radius=s(8), fill=BORA_E_BARDHE, outline=MURI_HIJE, width=s(2))
    d.rounded_rectangle([s(x), s(y), s(x + 104), s(y + 22)], radius=s(8), fill=PETROL)
    d.rectangle([s(x), s(y + 12), s(x + 104), s(y + 22)], fill=PETROL)
    for xx in (x + 24, x + 80):
        d.rounded_rectangle([s(xx - 3), s(y - 8), s(xx + 3), s(y + 8)], radius=s(3), fill=TRUNGU)
    for i in range(4):
        for j in range(5):
            c = DRITARE if (i, j) in ((1, 1), (3, 3)) else BORA_HIJE
            rreth(d, x + 16 + j * 18, y + 36 + i * 15, 5.5 if c == DRITARE else 4.5, c)
    for xx in (120, 560):
        shkurre(d, xx, 668, 22, rng)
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
    {"toka": toka, "prindert": prindert, "dimri": dimri, "stuhia": stuhia, "paketa": paketa}[lloji](d, rng)
    if lloji == "stuhia":
        qielli_me_re(img, rng)
    img = letra(img).resize((1200, 800), Image.LANCZOS)
    img.save(dalja, "JPEG", quality=86, optimize=True, progressive=True)


if __name__ == "__main__":
    main()
