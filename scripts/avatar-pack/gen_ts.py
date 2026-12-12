"""Écrit src/lib/avatarPack.ts à partir de pack.json : pièces choisies, identifiants, noms, niveaux."""
import json, pathlib, re, sys, unicodedata
import build_pack  # noqa: F401  (reconstruit pack.json)
from build_pack import data, move, TOK, CX, CY

P = json.load(open('pack.json'))
OUT = sys.argv[1] if len(sys.argv) > 1 else str(pathlib.Path(__file__).resolve().parents[2] / 'src/lib/avatarPack.ts')


def slug(s):
    s = unicodedata.normalize('NFKD', s.replace('œ', 'oe')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def pp(s):
    o = {'d': s['d'], 'f': s['f']}
    if s.get('r'): o['r'] = 1
    if s.get('ear'): o['ear'] = s['ear']
    return o


src = lambda k, n: [x for x in P[k] if x['src'] == n][0]
lv = lambda o, v: ({**o, 'level': v} if v else o)

# Base commune (avatar 27) : visage, cou, oreilles.
b = data[26]['s']
raw = lambda s: {'d': move(s['d'], 0, 0), 'f': TOK.get(s['f'], s['f'])}
BASE = dict(face=raw(b[10]), neck=raw(b[9]), earR=raw(b[0]), earL=raw(b[1]))

RENAME = {19: 'Boucles', 21: 'Houppe bouclée', 15: 'Longs avec frange'}
hairs = [dict(id='rase', label='Rasé', back=['@body', {**BASE['earL'], 'ear': 'L'}, {**BASE['earR'], 'ear': 'R'}, '@neck'], front=[], hc=[],
              ears=src('hair', 27)['ears'])]
for h in P['hair']:
    label = RENAME.get(h['src'], h['label'])
    o = dict(id=slug(label), label=label, back=[e if isinstance(e, str) else pp(e) for e in h['back']], front=[pp(s) for s in h['front']], hc=h['hc'])
    if h['fc']: o['face'] = [pp(s) for s in h['fc']]
    if h['ears']: o['ears'] = h['ears']
    hairs.append(lv(o, h['lv']))

TOP_RENAME = {15: 'Haut', 19: 'Bande'}
tops = []
for t in P['tops']:
    label = TOP_RENAME.get(t['src'], t['label'])
    o = dict(id=slug(label), label=label, dx=t['fx'], dy=t['fy'], b0=[pp(s) for s in t['b0']], b1=[pp(s) for s in t['b1']], tc=t['tc'])
    if t['noNeck']: o['noNeck'] = True
    tops.append(lv(o, t['lv']))

beards = [dict(id='aucune', label='Aucune', back=[], under=[], over=[])]
for x in P['beards']:
    beards.append(dict(id=slug(x['label']), label=x['label'], back=[pp(s) for s in x['back']], under=[pp(s) for s in x['under']], over=[pp(s) for s in x['over']]))

glasses = [dict(id='aucunes', label='Aucunes', shapes=[])]
for g in P['glasses']:
    glasses.append(lv(dict(id=slug(g['label']), label=g['label'], shapes=[pp(s) for s in g['shapes']]), g['lv']))

earrings = [dict(id='aucune', label='Aucune', shapes=[])]
for e in P['earrings']:
    earrings.append(dict(id=slug(e['label']), label=e['label'], shapes=[pp(s) for s in e['shapes']]))

def pick(kind, n, label, level=None):
    return lv(dict(id=slug(label), label=label, shapes=[pp(s) for s in src(kind, n)['shapes']]), level)

eyes = [pick('eyes', 27, 'Classiques'), pick('eyes', 9, 'Grands'), pick('eyes', 15, 'Petits'), pick('eyes', 28, 'Rieurs'),
        pick('eyes', 21, 'Joyeux'), pick('eyes', 30, 'Plissés')]
dot = sorted(src('eyes', 27)['shapes'], key=lambda s: s['d'])
left_dot = min(src('eyes', 27)['shapes'], key=lambda s: float(re.findall(r'-?\d+(?:\.\d+)?', s['d'])[0]))
right_arc = max(src('eyes', 28)['shapes'], key=lambda s: float(re.findall(r'-?\d+(?:\.\d+)?', s['d'])[0]))
eyes.append(dict(id='clin', label='Clin d’œil', level=2, shapes=[pp(left_dot), pp(right_arc)]))

mouths = [pick('mouths', 27, 'Grand rire'), pick('mouths', 17, 'Rire'), pick('mouths', 23, 'Sourire'), pick('mouths', 30, 'Petit'),
          pick('mouths', 14, 'Dents'), pick('mouths', 22, 'Dent du bonheur'), pick('mouths', 3, 'Fermée')]
noses = [pick('noses', 27, 'Petit'), pick('noses', 26, 'Rond'), pick('noses', 9, 'Moyen'), pick('noses', 10, 'Grand'), pick('noses', 8, 'Long')]

# Sourcils : ceux du pack (avatar 11) et trois variantes dessinées dans le même esprit.
fins = [{'d': move(s['d'], 0, -3), 'f': 'H'} for s in src('brows', 11)['shapes']]
def mirror(d):
    out, i = [], 0
    for tok in re.findall(r'[MLCZ]|-?\d+(?:\.\d+)?', d):
        if tok in 'MLCZ': out.append(tok); i = 0; continue
        v = float(tok); out.append(f'{(200 - v if i % 2 == 0 else v):g}'); i += 1
    return re.sub(r'([MLCZ]) ', r'\1', ' '.join(out))
def rr(x, y, w, h):
    r = h / 2
    return f'M{x + r:g} {y:g}L{x + w - r:g} {y:g}C{x + w + 0.2 * r:g} {y:g} {x + w + 0.2 * r:g} {y + h:g} {x + w - r:g} {y + h:g}L{x + r:g} {y + h:g}C{x - 0.2 * r:g} {y + h:g} {x - 0.2 * r:g} {y:g} {x + r:g} {y:g}Z'
arc = 'M69.5 69.5C71.5 62 87 58.5 91.5 65C92.3 66.3 91.6 68 90.2 68.3C88.9 68.6 88 67.9 87.4 67.2C83.8 62.9 75.8 63.6 74 70.5C73.6 72 72 72.8 70.6 72.3C69.5 71.9 69.2 70.6 69.5 69.5Z'
tilt = 'M70.2 60.4L91.6 65.2C93.2 65.6 94.2 67.2 93.8 68.8C93.4 70.4 91.8 71.4 90.2 71L68.8 66.2C67.2 65.8 66.2 64.2 66.6 62.6C67 61 68.6 60 70.2 60.4Z'
brows = [dict(id='aucun', label='Aucun', shapes=[]), dict(id='fins', label='Fins', shapes=fins),
         dict(id='epais', label='Épais', shapes=[{'d': rr(69.5, 59.5, 22, 9), 'f': 'H'}, {'d': mirror(rr(69.5, 59.5, 22, 9)), 'f': 'H'}]),
         dict(id='arques', label='Arqués', shapes=[{'d': arc, 'f': 'H'}, {'d': mirror(arc), 'f': 'H'}]),
         dict(id='determines', label='Déterminés', shapes=[{'d': tilt, 'f': 'H'}, {'d': mirror(tilt), 'f': 'H'}])]

for group in (hairs, tops, beards, glasses, earrings, eyes, mouths, noses, brows):
    ids = [x['id'] for x in group]
    assert len(ids) == len(set(ids)), ids

js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
ts = f'''\
// Fichier généré par scripts/avatar-pack/gen_ts.py à partir du pack « 30 Flat Design Avatars ». Ne pas modifier à la main.
// Chaque pièce est un chemin SVG (espace 200 x 200). Les pièces de tête sont posées sur le visage de référence ;
// la tenue indique de combien déplacer la tête (dx, dy) pour retrouver l'aplomb d'origine.
// Couleurs : « S », « S2 »… = teintes de peau, « H » = couleur des cheveux, le reste est fixe ou recoloré via hc / tc.

export interface PackPath {{ d: string; f: string; r?: 1; ear?: 'L' | 'R' }}
export interface PackItem {{ id: string; label: string; level?: number }}
export interface HairItem extends PackItem {{ back: (PackPath | '@body' | '@neck')[]; front: PackPath[]; face?: PackPath[]; ears?: {{ L?: number[]; R?: number[] }}; hc: string[] }}
export interface TopItem extends PackItem {{ dx: number; dy: number; b0: PackPath[]; b1: PackPath[]; tc: string[]; noNeck?: boolean }}
export interface BeardItem extends PackItem {{ back: PackPath[]; under: PackPath[]; over: PackPath[] }}
export interface ShapesItem extends PackItem {{ shapes: PackPath[] }}

export const BASE: {{ face: PackPath; neck: PackPath; earL: PackPath; earR: PackPath }} = {js(BASE)};
export const HAIRS: HairItem[] = {js(hairs)};
export const TOPS: TopItem[] = {js(tops)};
export const BEARDS: BeardItem[] = {js(beards)};
export const GLASSES: ShapesItem[] = {js(glasses)};
export const EARRINGS: ShapesItem[] = {js(earrings)};
export const EYES: ShapesItem[] = {js(eyes)};
export const MOUTHS: ShapesItem[] = {js(mouths)};
export const NOSES: ShapesItem[] = {js(noses)};
export const BROWS: ShapesItem[] = {js(brows)};
'''
open(OUT, 'w').write(ts)
print('written', OUT, len(ts), 'bytes')
for name, g in dict(hairs=hairs, tops=tops, beards=beards, glasses=glasses, earrings=earrings, eyes=eyes, mouths=mouths, noses=noses, brows=brows).items():
    print(name, len(g), [x['id'] + (f"({x['level']})" if x.get('level') else '') for x in g])
