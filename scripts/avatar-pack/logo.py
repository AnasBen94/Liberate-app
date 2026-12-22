"""Logo de Liberate : le papillon blanc sur violet uni, sans dégradé. Régénère toutes les tailles (iPhone, Android, démarrage, web).

    pip install playwright pillow && python3 scripts/avatar-pack/logo.py
"""
import io, pathlib, re

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
VIOLET = '#AC8FF2'
# Le tracé du papillon est celui du coach : une seule source.
TRACE = ''.join(re.findall(r"'([Mm][^']+Z)'", (ROOT / 'src/components/coach.tsx').read_text())[:2])


def svg(taille, fond=None, echelle=2.0, arrondi=0.0, encre='#FFFFFF'):
    carre = f'<rect width="1024" height="1024" rx="{1024 * arrondi}" fill="{fond}"/>' if fond else ''
    papillon = f'<g transform="translate(512 506) scale({echelle})"><path d="{TRACE}" fill="{encre}" fill-rule="evenodd"/></g>' if encre else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{taille}" height="{taille}" viewBox="0 0 1024 1024">{carre}{papillon}</svg>'


# fichier : (taille, réglages, opaque). L'icône iPhone est un carré plein : Apple arrondit les coins lui-même.
SORTIES = {
    'assets/images/icon.png': (1024, dict(fond=VIOLET), True),
    'assets/brand/icon-512.png': (512, dict(fond=VIOLET), True),
    'assets/images/splash-icon.png': (400, dict(fond=VIOLET, arrondi=0.225), False),
    'assets/images/favicon.png': (48, dict(fond=VIOLET, arrondi=0.225, echelle=2.2), False),
    'assets/images/android-icon-background.png': (1024, dict(fond=VIOLET, encre=None), True),
    'assets/images/android-icon-foreground.png': (1024, dict(echelle=1.29), False),
    'assets/images/android-icon-monochrome.png': (1024, dict(echelle=1.29), False),
}

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for nom, (t, reglages, opaque) in SORTIES.items():
            g = b.new_page(viewport={'width': t, 'height': t})
            g.set_content(f'<style>body{{margin:0;background:transparent}}svg{{display:block}}</style>{svg(t, **reglages)}')
            im = Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert('RGB' if opaque else 'RGBA')
            im.save(ROOT / nom)
            print(nom, im.size, im.mode)
            g.close()
        b.close()
