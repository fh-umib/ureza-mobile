"""Vendos 5 pamjet e aplikacionit në kornizë 1080 x 1920 për Google Play (issue #38).

python -I marka/store/kornizo.py <dosja me p1.png .. p5.png>
Çdo pamje është 806 px e gjerë (384 x 2.1). p1 (mirëseardhja) është 1512 px e lartë; te të tjerat
shtohet lart shiriti i telefonit, prandaj janë 1457 px.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RRENJA = Path(__file__).resolve().parents[2]
SHKRONJAT = RRENJA / "node_modules" / "@expo-google-fonts"
SERIF = str(SHKRONJAT / "source-serif-4/600SemiBold/SourceSerif4_600SemiBold.ttf")
FIGTREE = str(SHKRONJAT / "figtree/700Bold/Figtree_700Bold.ttf")
PETROL, BOJA, LETRA = "#175568", "#173C48", "#F5F1E8"

PAMJET = [
    ("p1", "1-miresevini", "Shtëpia jote në Kosovë,\ne parë nga dikush i besuar", LETRA, True),
    ("p2", "2-kerkesa", "Kërko një vizitë\npër shtëpinë ose prindërit", PETROL, False),
    ("p3", "3-deshmia", "Miku dëshmon me GPS\ndhe foto live nga kamera", PETROL, False),
    ("p4", "4-raporti", "Raport i qartë: shqip,\ngjermanisht ose anglisht", PETROL, False),
    ("p5", "5-oda", "Oda: historia e çdo vizite\nnë një vend", PETROL, False),
]
GJ, L, KORNIZA, LART = 806, 1512, 14, 352


def rrumbullak(madhesia, r):
    # 4x, që skajet të dalin të lëmuara
    m = Image.new("L", (madhesia[0] * 4, madhesia[1] * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), r * 4, fill=255)
    return m.resize(madhesia, Image.LANCZOS)


def shiriti(ekrani, ngjyra):
    d = ImageDraw.Draw(ekrani)
    d.text((48, 29), "10:30", font=ImageFont.truetype(FIGTREE, 26), fill=ngjyra, anchor="lm")
    d.rounded_rectangle((716, 18, 752, 38), 5, outline=ngjyra, width=3)
    d.rectangle((722, 24, 742, 32), fill=ngjyra)
    d.rectangle((754, 24, 757, 32), fill=ngjyra)


def main(burimi):
    for skedari, emri, titulli, sfondi, e_plote in PAMJET:
        foto = Image.open(burimi / f"{skedari}.png").convert("RGB")
        assert foto.width == GJ, (skedari, foto.size)
        ekrani = Image.new("RGB", (GJ, L), sfondi)
        ekrani.paste(foto, (0, 0 if e_plote else L - foto.height))
        shiriti(ekrani, BOJA if e_plote else "white")

        fleta = Image.new("RGB", (1080, 1920), PETROL)
        d = ImageDraw.Draw(fleta)
        d.multiline_text((540, 176), titulli, font=ImageFont.truetype(SERIF, 70), fill=LETRA, anchor="mm", align="center", spacing=14)
        x = (1080 - GJ) // 2
        trupi = (GJ + 2 * KORNIZA, L + 2 * KORNIZA)
        fleta.paste("#0B2530", (x - KORNIZA, LART - KORNIZA), rrumbullak(trupi, 62))
        fleta.paste(ekrani, (x, LART), rrumbullak((GJ, L), 48))
        fleta.save(Path(__file__).parent / f"pamja-{emri}-1080x1920.png", optimize=True)


main(Path(sys.argv[1]))
