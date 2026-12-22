"""Rend les avatars 3D prêts à choisir (assets/avatars) à partir de l'Atelier d'Anas et de src/lib/portraits.json.

Pour en ajouter un : créer l'avatar dans l'Atelier, copier ses 40 réglages dans portraits.json, relancer ce script,
puis ajouter la ligne dans src/components/portraits.ts.

    pip install playwright pillow && python3 scripts/avatar-pack/portraits.py
"""
import base64, io, json, pathlib
from PIL import Image, ImageChops, ImageFilter
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets' / 'avatars'
# Même cadrage que l'export de l'Atelier (CADRE dans atelier.html) : le buste remplit le rond.
CROP = (26, 8, 486, 468)
SIZE = 360

with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page()
    g.goto((ROOT / 'assets/avatar/atelier.html').as_uri())
    g.wait_for_function("() => !document.getElementById('liberateUse').disabled", timeout=60000)
    for name, options in json.loads((ROOT / 'src/lib/portraits.json').read_text()).items():
        url = g.evaluate('(s) => { const a = canvas(); draw(a, s); return a.toDataURL() }', options)
        im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
        # Ombre douce derrière le personnage : il se détache du fond, quelle que soit la couleur de profil.
        shade = Image.new('RGBA', im.size, (33, 23, 74, 0))
        shade.putalpha(ImageChops.offset(im.getchannel('A'), 0, 7).filter(ImageFilter.GaussianBlur(13)).point(lambda v: int(v * 0.34)))
        shade.alpha_composite(im)
        shade.crop(CROP).resize((SIZE, SIZE), Image.LANCZOS).save(OUT / f'{name}.webp', quality=86, method=6)
    b.close()

# Lumière du fond : clair en haut, plus profond en bas (posé sur la couleur de profil).
n = 256
halo = Image.new('RGBA', (n, n))
px = halo.load()
for y in range(n):
    for x in range(n):
        d = (((x / n - 0.5) ** 2 + (y / n - 0.34) ** 2) ** 0.5) / 0.62
        px[x, y] = (255, 255, 255, int(150 * (1 - d) ** 1.4)) if d < 1 else (33, 23, 74, int(min(1, (d - 1) * 2.2) * 58))
halo.save(OUT / 'halo.webp', quality=90, method=6)
print(len(list(OUT.glob('*.webp'))), 'images,', sum(f.stat().st_size for f in OUT.glob('*.webp')) // 1024, 'Ko')
