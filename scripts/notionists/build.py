"""Génère src/lib/notionists.ts à partir du pack « Notionists » de Zoish (CC0 1.0).

Usage : python3 build.py <dossier SVG du pack> [sortie]
Le dossier contient Base*.svg et les sous-dossiers Hair, Eyes, Brows, Lips, Nose, Beard, Body, Accessories, Gesture.
Positions des pièces : symbole « Avatar » du fichier Sketch du pack (toile 1744 x 1561).
"""
import json, os, re, subprocess, sys, tempfile
import xml.etree.ElementTree as ET

SVG_NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', SVG_NS)

# Ordre de dessin (du fond vers l'avant) et position de chaque pièce sur la toile.
LAYERS = [
    ('base', 'Base*.svg', (531, 285)),
    ('body', 'Body', (178, 855)),
    ('hair', 'Hair', (266, 5)),
    ('lips', 'Lips', (791, 669)),
    ('beard', 'Beard', (653, 603)),
    ('nose', 'Nose', (901, 466)),
    ('eyes', 'Eyes', (610, 478)),
    ('brows', 'Brows', (774, 455)),
    ('accessories', 'Accessories', (583, 137)),
    ('gesture', 'Gesture', (0, 357)),
]

num = re.compile(r'-?\d+\.\d+')
def rnd(s):
    return num.sub(lambda m: ('%.1f' % float(m.group())).rstrip('0').rstrip('.') or '0', s)

def clean(el, prefix):
    tag = el.tag.split('}')[-1]
    if tag == 'title':
        return None
    attrs = {}
    for k, v in el.attrib.items():
        k = k.split('}')[-1]
        if k == 'id':
            if tag in ('mask', 'clipPath', 'path', 'ellipse', 'circle', 'rect', 'polygon') and prefix:
                attrs['id'] = prefix + v
            continue
        if k in ('d', 'points', 'transform'):
            v = rnd(v)
        elif k in ('x', 'y', 'cx', 'cy', 'rx', 'ry', 'r', 'width', 'height', 'stroke-width'):
            v = rnd(v)
        elif k == 'href' and v.startswith('#'):
            v = '#' + prefix + v[1:]
        elif 'url(#' in v:
            v = v.replace('url(#', 'url(#' + prefix)
        if k == 'fill' and v == 'white':
            v = '#FFFFFF'
        attrs[k] = v
    kids = [c for c in (clean(c, prefix) for c in el) if c]
    if tag == 'g' and not kids:
        return None
    a = ''.join(f' {k}="{v}"' for k, v in attrs.items())
    inner = ''.join(kids)
    return f'<{tag}{a}>{inner}</{tag}>' if inner else f'<{tag}{a}/>'

def part(path, prefix):
    root = ET.parse(path).getroot()
    body = ''.join(x for x in (clean(c, prefix) for c in root) if x)
    return body

def bbox(path):
    """Boîte englobante visible d'une pièce, dans son propre repère (rendu par rsvg-convert)."""
    from PIL import Image
    with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
        subprocess.run(['rsvg-convert', path, '-o', tmp.name], check=True)
        alpha = Image.open(tmp.name).convert('RGBA').split()[3].point(lambda v: 255 if v > 30 else 0)
        return list(alpha.getbbox())

def top_line(path, pos):
    """Haut de la bouche à ses deux coins : [xG, yG, xD, yD] sur la toile (pour incliner la moustache)."""
    from PIL import Image
    with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
        subprocess.run(['rsvg-convert', path, '-o', tmp.name], check=True)
        alpha = Image.open(tmp.name).convert('RGBA').split()[3]
    x1, y1, x2, y2 = alpha.point(lambda v: 255 if v > 30 else 0).getbbox()
    w = x2 - x1
    def top(xa, xb):
        ys = [next((y for y in range(y1, y2) if alpha.getpixel((x, y)) > 30), None) for x in range(xa, xb)]
        ys = [y for y in ys if y is not None]
        return sum(ys) / len(ys)
    band = max(2, w // 5)
    return [pos[0] + x1 + band / 2, pos[1] + round(top(x1, x1 + band)), pos[0] + x2 - band / 2, pos[1] + round(top(x2 - band, x2))]

def top_under_nose(path, pos):
    """Point le plus haut de la barbe dans la bande sous le nez (x 880 à 1020 sur la toile)."""
    from PIL import Image
    with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
        subprocess.run(['rsvg-convert', path, '-o', tmp.name], check=True)
        alpha = Image.open(tmp.name).convert('RGBA').split()[3]
    w, h = alpha.size
    xs = range(max(0, 880 - pos[0]), min(w, 1020 - pos[0]))
    for y in range(h):
        if any(alpha.getpixel((x, y)) > 30 for x in xs):
            return pos[1] + y
    return pos[1] + h

def hole(path, pos):
    """Trou de la barbe autour de la bouche d'origine (centre 942, 755 sur la toile) : [haut, bas] du vide,
    mesuré sur une bande verticale au centre. Moustache seule : le trou commence sous elle ; menton seul : au-dessus."""
    from PIL import Image
    with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
        subprocess.run(['rsvg-convert', path, '-o', tmp.name], check=True)
        alpha = Image.open(tmp.name).convert('RGBA').split()[3]
    w, h = alpha.size
    cx, cy = 942 - pos[0], 755 - pos[1]
    def ink(y):
        return 0 <= y < h and any(alpha.getpixel((x, y)) > 30 for x in range(max(0, cx - 25), min(w, cx + 25)))
    up = cy
    while up >= 0 and not ink(up):
        up -= 1
    down = cy
    while down < h and not ink(down):
        down += 1
    return [pos[1] + up + 1, pos[1] + down]

# Hijabs : jamais avec la casquette.
HIJABS = {'62', '63'}

CAP_EDGE = [(583, 470), (695, 468), (791, 450), (887, 408), (935, 398), (1015, 411), (1079, 443), (1143, 490), (1175, 498), (1207, 486), (1222, 468)]

def edge_y(x):
    """Bord bas de la casquette sur la toile (et ses prolongements à gauche et à droite)."""
    if x < 583:
        return 515 if x < 420 else 470 + 45 * (583 - x) / 163
    if x > 1222:
        return 600
    for (x1, y1), (x2, y2) in zip(CAP_EDGE, CAP_EDGE[1:]):
        if x1 <= x <= x2:
            return y1 + (y2 - y1) * (x - x1) / (x2 - x1)
    return 470

def placed_alpha(path, pos):
    from PIL import Image
    with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
        subprocess.run(['rsvg-convert', path, '-o', tmp.name], check=True)
        im = Image.open(tmp.name).convert('RGBA').split()[3]
    can = Image.new('L', (1744, 1561), 0)
    can.paste(im, pos)
    return can.load()

def cap_poke(hair_path, cap_path):
    """Surface de cheveux qui dépasserait de la casquette (au-dessus de son bord, hors de la casquette)."""
    h = placed_alpha(hair_path, (266, 5))
    c = placed_alpha(cap_path, (583, 137))
    n = 0
    for x in range(300, 1400, 2):
        top = edge_y(x)
        for y in range(0, int(top), 2):
            if h[x, y] > 40 and c[x, y] <= 20:
                n += 1
    return n

def key(name):
    m = re.match(r'(\d+)', name)
    return int(m.group(1)) if m else -1

def main(src, out):
    data = {}
    for cat, folder, pos in LAYERS:
        if cat == 'base':
            data[cat] = {'pos': pos, 'items': [{'id': 'base', 'svg': part(os.path.join(src, folder), 'b')}]}
            continue
        items = []
        for f in sorted(os.listdir(os.path.join(src, folder)), key=key):
            if not f.endswith('.svg') or f.startswith('*'):
                continue
            n = key(f)
            item = {'id': str(n), 'svg': part(os.path.join(src, folder, f), f'{cat[0]}{n}_')}
            if cat == 'hair' and str(n) not in HIJABS and cap_poke(os.path.join(src, folder, f), os.path.join(src, 'Accessories', '1.svg')) < 3000:
                # Coiffure assez courte pour la casquette : presque rien ne dépasse, la coupe ne se voit pas.
                item['k'] = 1
            if cat in ('lips', 'beard', 'nose'):
                # Boîte visible de la pièce sur la toile : la barbe s'adapte à la bouche, sous le nez.
                b = bbox(os.path.join(src, folder, f))
                item['b'] = [pos[0] + b[0], pos[1] + b[1], pos[0] + b[2], pos[1] + b[3]]
                if cat == 'lips':
                    item['t'] = [round(v) for v in top_line(os.path.join(src, folder, f), pos)]
                if cat == 'beard':
                    item['h'] = hole(os.path.join(src, folder, f), pos)
                    item['n'] = top_under_nose(os.path.join(src, folder, f), pos)
            items.append(item)
        if cat == 'hair':
            # Coiffures ajoutées (dessinées pour Liberate dans le même style) : scripts/notionists/extra-hair.
            here = os.path.dirname(os.path.abspath(__file__))
            sys.path.insert(0, here)
            from extra_hair import LABELS
            for name, label in LABELS.items():
                fpath = os.path.join(here, 'extra-hair', f'{name}.svg')
                item = {'id': f'x-{name}', 'label': label, 'svg': part(fpath, f'x{name.replace("-", "")}_')}
                if cap_poke(fpath, os.path.join(src, 'Accessories', '1.svg')) < 3000:
                    item['k'] = 1
                items.append(item)
        data[cat] = {'pos': pos, 'items': items}
    with open(out, 'w') as fh:
        fh.write('// Fichier généré par scripts/notionists/build.py à partir du pack « Notionists » de Zoish\n')
        fh.write('// (https://heyzoish.gumroad.com/l/notionists, licence CC0 1.0). Ne pas modifier à la main.\n')
        fh.write('// Chaque pièce est du SVG (traits noirs, aplats blancs) posé à sa place sur la toile 1744 x 1561.\n\n')
        fh.write('/** b : boîte visible [x1, y1, x2, y2] sur la toile (bouches, barbes, nez) ; h : trou de la barbe autour de la bouche [haut, bas] ; t : haut de la bouche à ses coins [xG, yG, xD, yD] ; n : haut de la barbe sous le nez ; k : coiffure compatible avec la casquette. */\n')
        fh.write('export interface NotionPart { id: string; svg: string; b?: [number, number, number, number]; h?: [number, number]; t?: [number, number, number, number]; n?: number; k?: 1; label?: string }\n')
        fh.write('export interface NotionLayer { pos: [number, number]; items: NotionPart[] }\n\n')
        fh.write('export const NOTIONISTS: Record<string, NotionLayer> = ')
        fh.write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
        fh.write(';\n')
    print(out, os.path.getsize(out), {k: len(v['items']) for k, v in data.items()})

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../../src/lib/notionists.ts'))
