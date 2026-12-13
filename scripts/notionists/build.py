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
            if tag in ('mask', 'path', 'ellipse', 'circle', 'rect', 'polygon') and prefix:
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
            if cat == 'lips':
                # Centre visible de la bouche, sur la toile : la barbe et la moustache s'y alignent.
                b = bbox(os.path.join(src, folder, f))
                item['c'] = [round(pos[0] + (b[0] + b[2]) / 2), round(pos[1] + (b[1] + b[3]) / 2)]
            items.append(item)
        data[cat] = {'pos': pos, 'items': items}
    with open(out, 'w') as fh:
        fh.write('// Fichier généré par scripts/notionists/build.py à partir du pack « Notionists » de Zoish\n')
        fh.write('// (https://heyzoish.gumroad.com/l/notionists, licence CC0 1.0). Ne pas modifier à la main.\n')
        fh.write('// Chaque pièce est du SVG (traits noirs, aplats blancs) posé à sa place sur la toile 1744 x 1561.\n\n')
        fh.write('/** c : centre visible de la pièce sur la toile (bouches seulement). */\n')
        fh.write('export interface NotionPart { id: string; svg: string; c?: [number, number] }\n')
        fh.write('export interface NotionLayer { pos: [number, number]; items: NotionPart[] }\n\n')
        fh.write('export const NOTIONISTS: Record<string, NotionLayer> = ')
        fh.write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
        fh.write(';\n')
    print(out, os.path.getsize(out), {k: len(v['items']) for k, v in data.items()})

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../../src/lib/notionists.ts'))
