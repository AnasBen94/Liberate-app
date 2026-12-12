"""Découpe les 30 avatars du pack en pièces interchangeables.

Entrée : dedup.json (formes de chaque avatar, espace 200x200).
Sortie : pack.json (coiffures, tenues, barbes, lunettes, yeux, bouches, nez, boucles d'oreilles),
toutes les pièces de tête ramenées sur le visage de référence (avatar 27).
"""
import json, re, unicodedata
from classify import classify, face_info

data = json.load(open('dedup.json'))

# Couleurs de peau du pack -> jetons recolorés selon la teinte choisie.
TOK = {'#F4AF9F': 'S', '#F6928A': 'S2', '#F87675': 'S3', '#F7A29C': 'S4', '#D77D41': 'S', '#B5612A': 'S2', '#D2988B': 'S5'}

# Réglages par avatar : rôles corrigés (o), couleurs de cheveux (hc) et de tenue (tc) recolorables,
# noms affichés, niveaux de déblocage.
SPEC = {
    1: dict(o={}, hc=['#002439'], tc=['#31EC7C'], hair='Carré et bandeau', top='Col dentelle'),
    2: dict(o={22: 'hf', 23: 'hf', 24: 'hf'}, hc=[], tc=['#7E42B9'], hair='Bonnet arc-en-ciel', top='Débardeur'),
    3: dict(o={6: 'x', 19: 'm', 23: 'hf'}, hc=[], tc=['#415E6F'], hair='Casquette de police', hair_lv=4, top='Police', top_lv=4, glasses='Aviateur'),
    4: dict(o={}, hc=['#002439'], tc=['#003343', '#56788B'], hair='Banane', top='Costume', glasses='Carrées bleues'),
    5: dict(o={13: 'x'}, hc=['#EA259B'], tc=['#415E6F'], hair='Longs sur le côté', top='Épaules nues'),
    6: dict(o={10: 'x'}, hc=['#FBDF63'], tc=['#5C51C7', '#4B42A3'], hair='Mèche', top='Pull rayé'),
    7: dict(o={0: 'hb', 9: 'fc', 10: 'fc'}, hc=[], tc=['#D51782'], hair='Hijab', top='Tunique'),
    8: dict(o={0: 'hb', 1: 'hb', 9: 'hb', 10: 'hb', 14: 'x', 15: 'hf', 16: 'gl', 17: 'gl', 21: 'body', 22: 'body', 26: 'x', 28: 'er', 29: 'er'},
            hc=['#002439'], tc=['#1E90FF'], hair='Pirate', hair_lv=3, top='Pirate', top_lv=3, beard='Pirate', glasses='Cache-œil', glasses_lv=3, earrings='Clous dorés'),
    9: dict(o={0: 'hb', 1: 'hb', 2: 'hb', 5: 'x', 6: 'x', 7: 'x', 8: 'x', 9: 'x', 10: 'x', 11: 'body0', 12: 'body0', 14: 'bd', 15: 'hf', 21: 'hf', 22: 'hf', 23: 'hf', 24: 'hf'},
            hc=[], tc=['#FFFFFF', '#DAE1EA'], hair='Keffieh', top='Thobe', beard='Courte'),
    10: dict(o={10: 'hf', 12: 'm', 13: 'm', 14: 'm', 16: 'hf', 17: 'hf'}, hc=['#003343'], tc=['#ED2061', '#C71E54'], hair='Casquette', top='Bretelles', beard='Bûcheron'),
    11: dict(o={15: 'br', 16: 'br', 18: 'gl', 20: 'gl', 21: 'gl'}, hc=['#FBDF63'], tc=['#FF4656'], hair='Ébouriffés', top='Col blanc', glasses='Rondes violettes'),
    13: dict(o={j: 'gl' for j in range(13, 22)}, hc=['#002439'], tc=['#1565B2', '#1A7BD9'], hair='Frisés', top='Marinière', glasses='Soleil jaunes'),
    14: dict(o={12: 'm'}, hc=['#ED4042'], tc=['#FFA402'], hair='Courts', top='T-shirt', beard='Fournie', glasses='Carrées violettes'),
    15: dict(o={16: 'x'}, hc=['#F9D11F'], tc=['#F83CB6', '#D51782'], hair='Longs avec frange', top='Haut rose'),
    16: dict(o={1: 'body', 6: 'x', 7: 'x', 8: 'x', 11: 'x', 15: 'nose', 17: 'x'}, hc=['#003343'], tc=['#1A7BD9', '#1E90FF', '#1565B2'], hair='Dégarni', top='Blouson', beard='Moustache'),
    17: dict(o={5: 'body', 15: 'gl', 16: 'gl', 17: 'gl', 18: 'gl', 19: 'gl', 20: 'er', 21: 'er'}, hc=['#FBDF63'], tc=['#F83CB6'], hair='Volume', top='Veste', glasses='Soleil roses', earrings='Perles roses'),
    18: dict(o={0: 'hb', 1: 'hb', 3: 'hb', 5: 'hf', 6: 'gl', 11: 'hf', 12: 'hf', 13: 'gl', 14: 'gl'}, hc=[], tc=['#ED2061'],
             hair='Héros', hair_lv=6, top='Super-héros', top_lv=6, glasses='Masque', glasses_lv=6),
    19: dict(o={}, hc=['#ED4042'], tc=['#6C5FEA'], hair='Boucles', top='Rayure', glasses='Casque VR', glasses_lv=5),
    20: dict(o={0: 'x', 1: 'x', 2: 'x', 30: 'x', 3: 'bodyk', 7: 'gl', 8: 'gl', 14: 'gl', 15: 'x', **{j: 'gl' for j in range(16, 24)}},
             hc=[], tc=['#B5612A'], hair=None, top='Cyborg', top_lv=10, glasses='Cyborg', glasses_lv=10),
    21: dict(o={}, hc=['#ED4042'], tc=['#003343', '#415E6F'], hair='Bouclés', top='Pull'),
    22: dict(o={3: 'x', 4: 'x', 5: 'x', 6: 'x', 7: 'x', 8: 'x', 9: 'body', 10: 'bd', 18: 'hf', 19: 'hf', 20: 'hf'}, hc=[], tc=['#003343', '#000000'], no_neck=True,
             hair='Bonnet', top='Col roulé', beard='De 3 jours'),
    23: dict(o={5: 'x', 6: 'x', 7: 'x', 8: 'x', 9: 'x', 10: 'x'}, hc=['#002439'], tc=['#7E42B9'], hair='Longs et lisses', top='Fleur'),
    24: dict(o={6: 'hb', 13: 'bd'}, hc=['#002439'], tc=['#FFA402'], hair='Turban', top='Poche', beard='Longue'),
    25: dict(o={14: 'x'}, hc=['#FBDF63'], tc=['#A267F8'], hair='Mi-longs', top='Col volant'),
    26: dict(o={0: 'body', 13: 'hf', 15: 'hf', 18: 'body'}, hc=[], tc=['#6C5FEA'], hair='Casquette de côté', top='Chaîne'),
    27: dict(o={6: 'body'}, hc=['#003343'], tc=['#1565B2', '#1E90FF'], hair='Mèche courte', top='Sweat à capuche'),
    28: dict(o={20: 'er', 21: 'er'}, hc=['#003343'], tc=['#EA259B', '#FF60CF'], hair='Afro', top='Robe rayée', earrings='Pendantes'),
    29: dict(o={9: 'gl', 10: 'glh', 12: 'gl', 13: 'glh', 15: 'gl', 19: 'x'}, hc=['#56788B'], tc=['#1A7BD9'], hair='Chauve', top='Chemise', glasses='Rondes'),
    30: dict(o={1: 'bodyk', 8: 'fc', 13: 'gl', 14: 'gl', 15: 'gl', 18: 'x'}, hc=['#56788B'], tc=['#F79E60'], hair='Chignon', top='Gilet', glasses='Rouges'),
}

CANON = 27
_, CX, CY = face_info(data[CANON - 1])


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def num(v):
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    return '0' if s == '-0' else s


def move(d, dx, dy):
    """Déplace un chemin (commandes absolues M/L/C/Z) et l'écrit avec une décimale."""
    out, i = [], 0
    for tok in re.findall(r'[MLCZ]|-?\d+(?:\.\d+)?', d):
        if tok in 'MLCZ':
            out.append(tok); i = 0; continue
        v = float(tok) + (dx if i % 2 == 0 else dy); i += 1
        out.append(num(v))
    s = ''
    for t in out:
        if t in 'MLCZ': s += t
        else: s += ('' if s[-1:] in 'MLCZ' else ' ') + t
    return re.sub(r' -', '-', s)


def bbox(d):
    nums = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', d)]
    xs, ys = nums[0::2], nums[1::2]
    return [min(xs), min(ys), max(xs), max(ys)]


def shape(s, dx, dy, tok=True):
    p = {'d': move(s['d'], dx, dy), 'f': (TOK.get(s['f'], s['f']) if tok else s['f'])}
    if s.get('r'): p['r'] = 'evenodd'
    return p


hair, tops, beards, glasses, eyes, mouths, noses, earrings, brows_src = [], [], [], [], [], [], [], [], []
for n, a in enumerate(data, 1):
    if n == 12:  # coiffe à plumes : pas reprise
        continue
    sp = SPEC[n]
    c = classify(n, a)
    R = c['roles']
    for j, r in sp['o'].items():
        R[j] = r
    F, fx, fy = c['F'], c['fx'], c['fy']
    dx, dy = CX - fx, CY - fy
    sh = a['s']
    H = lambda j, tok=True: shape(sh[j], dx, dy, tok)
    idx = lambda role: [j for j, r in enumerate(R) if r == role]
    body_idx = [j for j, r in enumerate(R) if r in ('body', 'bodyk', 'body0')]

    # Tenue : formes à leur place (ancrées en bas du cercle) + position du visage d'origine.
    b0 = [shape(sh[j], 0, 0, R[j] != 'bodyk') for j in body_idx if j < F or R[j] == 'body0']
    b1 = [shape(sh[j], 0, 0, R[j] != 'bodyk') for j in body_idx if j > F and R[j] != 'body0']
    tops.append(dict(src=n, label=sp['top'], lv=sp.get('top_lv'), fx=round(fx - CX, 1), fy=round(fy - CY, 1), b0=b0, b1=b1, tc=sp['tc'], noNeck=sp.get('no_neck', False)))

    # Coiffure : pile arrière dans l'ordre d'origine (oreilles, repères tenue et cou), avant, visage découpé.
    if sp.get('hair'):
        back, ears, first_body = [], {}, min([j for j in body_idx if j < F], default=0)
        has_neck = bool(idx('neck'))
        er = idx('er')
        for j in range(F):
            if j == first_body:
                back.append('@body')
                if not has_neck: back.append('@neck')
            r = R[j]
            if r == 'hb': back.append(H(j))
            elif r == 'ear':
                side = 'L' if sh[j]['bb'][0] < 100 else 'R'
                e = H(j); e['ear'] = side; back.append(e)
                b = bbox(e['d']); ears[side] = [round((b[0] + b[2]) / 2, 1), round((b[1] + b[3]) / 2, 1)]
            elif r == 'neck': back.append('@neck')
        if '@body' not in back: back.insert(0, '@body')
        if '@neck' not in back: back.insert(back.index('@body') + 1, '@neck')
        front = [H(j) for j in range(F + 1, len(sh)) if R[j] == 'hf']
        fc = [H(j) for j in idx('fc')] if idx('fc') else None
        if R[F] == 'fc': fc = [H(F)] + (fc or [])
        hair.append(dict(src=n, label=sp['hair'], lv=sp.get('hair_lv'), back=back, front=front, fc=fc, ears=ears or None, hc=sp['hc']))

    # Barbe : arrière (avant le visage), sous la bouche, par-dessus la bouche.
    if sp.get('beard'):
        beards.append(dict(src=n, label=sp['beard'], back=[H(j) for j in idx('bb')], under=[H(j) for j in idx('bd')], over=[H(j) for j in idx('st')]))

    # Lunettes : les « trous » (glh) sont fusionnés dans la forme précédente en pair-impair.
    if sp.get('glasses'):
        gl = []
        for j, r in enumerate(R):
            if r == 'gl': gl.append(H(j))
            elif r == 'glh':
                gl[-1]['d'] += H(j)['d']; gl[-1]['r'] = 'evenodd'
        glasses.append(dict(src=n, label=sp['glasses'], lv=sp.get('glasses_lv'), shapes=gl))

    # Boucles d'oreilles : rattachées à l'oreille la plus proche.
    if sp.get('earrings'):
        ear_c = {('L' if sh[j]['bb'][0] < 100 else 'R'): sh[j]['bb'] for j in idx('ear')}
        pieces = []
        for j in idx('er'):
            side = 'L' if sh[j]['bb'][0] < 100 else 'R'
            eb = ear_c[side]; ex, ey = (eb[0] + eb[2]) / 2, (eb[1] + eb[3]) / 2
            p = shape(sh[j], -ex, -ey); p['ear'] = side; pieces.append(p)
        earrings.append(dict(src=n, label=sp['earrings'], shapes=pieces))

    e = idx('e')
    if len(e) == 2: eyes.append(dict(src=n, shapes=[H(j) for j in e]))
    m = idx('m')
    if m: mouths.append(dict(src=n, shapes=[H(j) for j in m]))
    no = [j for j in idx('nose')]
    if no: noses.append(dict(src=n, shapes=[H(no[-1])]))
    br = idx('br')
    if len(br) == 2: brows_src.append(dict(src=n, shapes=[H(j) for j in br]))

json.dump(dict(canon=dict(cx=CX, cy=CY), hair=hair, tops=tops, beards=beards, glasses=glasses, eyes=eyes, mouths=mouths, noses=noses, earrings=earrings, brows=brows_src),
          open('pack.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in dict(hair=hair, tops=tops, beards=beards, glasses=glasses, eyes=eyes, mouths=mouths, noses=noses, earrings=earrings, brows=brows_src).items()})
print('face anchor', CX, CY)
