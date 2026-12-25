# Marka e Urëzës për Google Play

Nga kiti i markës i profesorit ("Urëza: marka dhe klientët e parë", 9 dhjetor 2026, koncepti C).
Ky dosje nuk hyn në aplikacion; është për faqen e Play Store dhe për ndryshimet e ardhshme.

- `store/feature-graphic-1024x500.png`: grafika e Play Store. Teksti i vogël u ndryshua (issue #23):
  "brenda 24 orëve" u bë "Raporti me foto live, GPS dhe zë, sapo Miku të kryejë vizitën.",
  sepse aplikacioni nuk e premton afatin 24 orë. Shkronja: Figtree Regular 20 px, ngjyra #CFE0E6.
  Titulli u ndryshua më 23 dhjetor 2026 (issue #38): "në Mitrovicë" u bë "në Kosovë", sepse Urëza punon
  në gjithë Kosovën. Shkronja: Source Serif 4 SemiBold 35 px, e bardhë.
- `store/play-store-icon-512.png`: ikona 512 × 512 për listimin (Google e rrumbullakon vetë).
- `svg/`: origjinalet e ikonës (ndrysho këto, jo PNG-të). Logoja brenda aplikacionit
  (`src/components/UrezaLogo.tsx`) përdor të njëjtat koordinata si `svg/icon.svg`.

Brenda aplikacionit:

- `assets/images/ilustrimi-shtepia.jpg`: ilustrimi i shtëpisë në ekranin e mirëseardhjes, nga kiti
  (`brand/ilustrimi-shtepia.png`, 1536 × 1024). U zvogëlua në 1200 × 800 dhe u ruajt si JPEG (108 KB).
- `assets/images/ilustrimi-toka.jpg`: Kontrolli i tokës (#29). I vizatuar me kod nga Tringa me ndihmën
  e Claude, më 11 dhjetor 2026, me `marka/ilustrimet/vizato.py` (Python, Pillow), me ngjyrat e marrura
  nga ilustrimi i shtëpisë: qielli letër, mali petrol me borë, kodrat ulliri, rruga petrol poshtë.
  1200 × 800, JPEG (82 KB). Pa njerëz, pa tekst, pa logo. Bëhet përsëri me:
  `python -I marka/ilustrimet/vizato.py toka assets/images/ilustrimi-toka.jpg`.
- `assets/images/ilustrimi-prindert.jpg`, `ilustrimi-dimri.jpg`, `ilustrimi-stuhia.jpg`,
  `ilustrimi-paketa.jpg`: prindërit (dy figura të vogla në stol, pa fytyra), para dimrit (borë, oxhak
  me tym), pas stuhisë (re, shi, degë e rrëzuar te muri) dhe paketa mujore (kalendar me dy ditë të
  shënuara). Vizatuar me kod nga Claude për Fluturën më 11 dhjetor 2026, me të njëjtin skript dhe
  të njëjtat ngjyra; po aty u rregullua edhe pema e tokës (trungu brenda kurorës, pa degë mbi gjethe).
  Bëhen përsëri me `python -I marka/ilustrimet/vizato.py <prindert|dimri|stuhia|paketa> assets/images/ilustrimi-<emri>.jpg`.
- Që nga 11 dhjetor 2026 aplikacioni nuk ka më foto të përgjithshme (u hoqën `assets/images/pronat/`):
  kur pronari nuk ka vendosur foton e vet, shfaqet ilustrimi. Fotot e vërteta vijnë vetëm nga pronari
  ose nga Miku në vizitë.

Pamjet e ekranit për Play Store (`store/pamja-1-…` deri `pamja-5-…`, 1080 × 1920 PNG, issue #38):
mirëseardhja, kërkesa për vizitë, dëshmia e Mikut, raporti dhe Oda. Bërë më 23 dhjetor 2026 nga kodi i
`main`-it, i hapur në shfletues me madhësi telefoni dhe me server prove (jo nga APK-ja). Të gjitha të dhënat
janë fiktive; "fotot" e Mikut janë prerje nga ilustrimi i shtëpisë. Kornizën, titullin dhe shiritin lart
(ora, bateria) i vizaton `store/kornizo.py`: `python -I marka/store/kornizo.py <dosja me p1.png … p5.png>`.

Ngjyrat: petrol #175568 · boja #173C48 · letra #F5F1E8 · drita (vetëm logo) #E0A84A.
