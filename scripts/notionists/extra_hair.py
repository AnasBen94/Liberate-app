"""Coiffures ajoutées à Liberate, dessinées dans le style Notionists.

Le style du pack : des masses noires pleines, aux bords organiques (lobes arrondis de tailles inégales, mèches en
pointe), presque sans détail blanc — au plus une fine coupe blanche pour séparer une raie, des tresses ou des
vagues. Création originale (pas de tracé d'images existantes).

Chaque coiffure est écrite comme une pièce du pack : un SVG de 1059 x 993 posé en (266, 5) sur la toile de
l'avatar. Les coordonnées ci-dessous sont celles de la toile (1744 x 1561) ; elles sont décalées à l'écriture.

Usage : python3 extra_hair.py  (écrit extra-hair/*.svg)
"""
import math
import os
import random

OX, OY = 266, 5
OUT = os.path.join(os.path.dirname(__file__), 'extra-hair')
BLACK = '#000000'
WHITE = '#FFFFFF'


def f(v):
    return ('%.1f' % v).rstrip('0').rstrip('.')


def P(x, y):
    return f'{f(x - OX)} {f(y - OY)}'


# ————— Géométrie —————

def catmull(pts, n=16, closed=True):
    """Points d'une courbe lisse passant par pts."""
    res = []
    m = len(pts)
    rng = range(m) if closed else range(m - 1)
    for i in rng:
        p0 = pts[(i - 1) % m] if closed or i > 0 else pts[i]
        p1, p2 = pts[i], pts[(i + 1) % m]
        p3 = pts[(i + 2) % m] if closed or i + 2 < m else p2
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            res.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    if not closed:
        res.append(pts[-1])
    return res


def smooth(pts, closed=True, t=0.5):
    """Tracé SVG lisse (Catmull-Rom → Bézier) passant par les points."""
    n = len(pts)
    seg = range(n) if closed else range(n - 1)
    d = f'M{P(*pts[0])}'
    for i in seg:
        p0 = pts[(i - 1) % n] if closed or i > 0 else pts[i]
        p1, p2 = pts[i], pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed or i + 2 < n else p2
        c1 = (p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3)
        c2 = (p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3)
        d += f'C{P(*c1)} {P(*c2)} {P(*p2)}'
    return d + ('Z' if closed else '')


def resample(pts, step):
    out = [pts[0]]
    acc = 0.0
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b)
        if L == 0:
            continue
        pos = step - acc
        while pos <= L:
            t = pos / L
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            pos += step
        acc = (acc + L) % step
    return out


def fill(d, color=BLACK):
    return f'<path d="{d}" fill="{color}"/>'


def circle(x, y, r, color=BLACK):
    return f'<path d="M{P(x - r, y)}a{f(r)} {f(r)} 0 1 0 {f(2 * r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2 * r)} 0Z" fill="{color}"/>'


def ellipse(x, y, rx, ry, angle, color=BLACK):
    pts = []
    a = math.radians(angle)
    for k in range(24):
        t = 2 * math.pi * k / 24
        ex, ey = rx * math.cos(t), ry * math.sin(t)
        pts.append((x + ex * math.cos(a) - ey * math.sin(a), y + ex * math.sin(a) + ey * math.cos(a)))
    return fill(smooth(pts), color)


def lobes(path_pts, rmin, rmax, seed, spacing=0.9, inset=0.35):
    """Lobes ronds de tailles inégales posés le long d'un bord (boucles, volume) — comme les coiffures frisées du pack."""
    rnd = random.Random(seed)
    curve = catmull(path_pts, n=20, closed=False)
    out = ''
    s = 0.0
    total = sum(math.dist(a, b) for a, b in zip(curve, curve[1:]))
    while s < total:
        r = rnd.uniform(rmin, rmax)
        # point à l'abscisse s
        acc = 0.0
        for a, b in zip(curve, curve[1:]):
            L = math.dist(a, b)
            if acc + L >= s:
                t = (s - acc) / L if L else 0
                x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                nx, ny = (b[1] - a[1]) / (L or 1), -(b[0] - a[0]) / (L or 1)
                break
            acc += L
        out += circle(x - nx * r * inset, y - ny * r * inset, r)
        s += r * spacing * 2 * rnd.uniform(0.7, 1.0)
    return out


def strand(pts, width, color=WHITE):
    """Mèche effilée (pleine, qui s'affine aux deux bouts) le long d'une courbe."""
    c = catmull(pts, n=12, closed=False)
    left, right = [], []
    for i, (x, y) in enumerate(c):
        a = c[max(0, i - 1)]
        b = c[min(len(c) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        t = i / (len(c) - 1)
        w = width * math.sin(math.pi * t) ** 0.8 / 2
        left.append((x - dy / L * w, y + dx / L * w))
        right.append((x + dy / L * w, y - dx / L * w))
    poly = left + right[::-1]
    return fill('M' + 'L'.join(P(*p) for p in poly) + 'Z', color)


def strand_full(pts, width, color=BLACK):
    """Bande pleine d'épaisseur constante qui s'affine seulement au bout (tresse, mèche longue)."""
    c = catmull(pts, n=12, closed=False)
    left, right = [], []
    for i, (x, y) in enumerate(c):
        a = c[max(0, i - 1)]
        b = c[min(len(c) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        t = i / (len(c) - 1)
        w = width / 2 * (1 - 0.35 * t) * (min(1, (1 - t) * 8) ** 0.5)
        left.append((x - dy / L * w, y + dx / L * w))
        right.append((x + dy / L * w, y - dx / L * w))
    return fill('M' + 'L'.join(P(*p) for p in left + right[::-1]) + 'Z', color)


def tip(base_a, base_b, point, bend=0.0):
    """Mèche en pointe : base (a, b), pointe au bout, légèrement courbée."""
    mx, my = (base_a[0] + point[0]) / 2, (base_a[1] + point[1]) / 2
    nx, ny = (base_b[0] + point[0]) / 2, (base_b[1] + point[1]) / 2
    return fill(f'M{P(*base_a)}Q{P(mx + bend, my)} {P(*point)}Q{P(nx + bend, ny)} {P(*base_b)}Z')


def svg(body, title):
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg width="1059px" height="993px" viewBox="0 0 1059 993" xmlns="http://www.w3.org/2000/svg">'
        f'<title>Hair/{title}</title><g fill="none" fill-rule="evenodd">{body}</g></svg>\n'
    )


# ————— Repères de la tête (toile) —————
# Calotte : le crâne et l'arrière de la tête, couverts même par une coupe très courte (sens horaire depuis la nuque).
CAP = [(608, 610), (546, 586), (510, 515), (500, 435), (518, 352), (565, 282), (640, 230), (735, 196), (840, 178),
       (945, 177), (1040, 195), (1110, 236), (1150, 298), (1160, 372), (1142, 425)]
# Bas de la calotte : tempe droite → front → devant de l'oreille → derrière l'oreille.
FRONT = [(1112, 418), (1060, 372), (985, 352), (900, 350), (815, 360), (745, 382), (695, 418), (664, 468), (654, 528),
         (640, 512), (612, 500), (585, 515), (575, 562)]


def cap_shape(extra_top=0.0, front=FRONT):
    top = [(x, y - extra_top * max(0.0, (470 - y) / 290)) for x, y in CAP]
    return top[:-1] + [(1140, 412)] + front


def bob_at(pts, dy):
    return [(x, y + dy) for x, y in pts]


HAIRS = {}
LABELS = {}


def hair(name, label):
    def deco(fn):
        HAIRS[name] = fn
        LABELS[name] = label
        return fn
    return deco


# ————— Coupes courtes et mi-longues —————

@hair('french-crop', 'Coupe courte')
def french_crop():
    # Dessus court et dense, frange droite un peu dentelée, petite patte devant l'oreille.
    shape = cap_shape(28, [(1122, 404), (1090, 412), (1050, 400), (1000, 410), (950, 398), (900, 408), (850, 396),
                           (800, 406), (752, 404), (712, 424), (682, 462), (664, 510), (656, 540), (640, 512),
                           (612, 500), (585, 515), (575, 562)])
    out = fill(smooth(shape))
    out += lobes([(560, 330), (640, 240), (760, 175), (900, 152), (1030, 168), (1120, 220), (1160, 300)], 26, 40, 11, inset=0.5)
    # Frange : petites pointes.
    out += tip((700, 420), (746, 404), (712, 462), bend=-4)
    out += tip((650, 480), (676, 470), (662, 560))
    return out


@hair('texture-crop', 'Crop bouclé')
def texture_crop():
    # Boucles serrées sur le dessus et en frange, côtés courts.
    shape = cap_shape(20)
    out = fill(smooth(shape))
    out += lobes([(540, 420), (548, 330), (620, 245), (730, 180), (860, 150), (990, 158), (1100, 205), (1162, 290), (1170, 380)],
                 30, 50, 21, inset=0.45)
    # Frange bouclée sur le front.
    out += lobes([(1130, 392), (1060, 380), (980, 372), (900, 372), (820, 380), (750, 398), (700, 430)], 22, 34, 22, inset=0.45)
    out += tip((650, 480), (676, 470), (662, 556))
    return out


@hair('curtain', 'Raie au milieu')
def curtain():
    # Mèches qui tombent de chaque côté d'une raie, pointes recourbées vers l'extérieur.
    shape = [(600, 700), (540, 640), (505, 540), (500, 440), (522, 340), (575, 262), (660, 205), (770, 168), (890, 155),
             (1010, 168), (1100, 210), (1160, 285), (1178, 380), (1170, 470), (1150, 528), (1130, 500), (1118, 450),
             (1090, 400), (1040, 360), (975, 330), (912, 310), (880, 322), (840, 345), (790, 380), (748, 428), (718, 484),
             (700, 545), (676, 548), (660, 520), (638, 505), (610, 500), (588, 520), (588, 600), (600, 650)]
    out = fill(smooth(shape))
    out += tip((690, 520), (722, 500), (708, 590), bend=-8)
    out += tip((1128, 470), (1166, 470), (1150, 560), bend=10)
    out += lobes([(540, 380), (600, 270), (720, 190), (880, 150), (1040, 172), (1140, 240)], 34, 46, 31, inset=0.55)
    # Raie : fine coupe blanche effilée.
    out += strand([(898, 175), (905, 245), (900, 312)], 16)
    return out


@hair('mullet', 'Mulet')
def mullet():
    # Court devant, long et effilé dans la nuque.
    front = [(1122, 404), (1080, 412), (1030, 400), (980, 410), (930, 398), (880, 408), (820, 398), (760, 410), (718, 428),
             (684, 462), (662, 514), (654, 540), (640, 512), (612, 500), (594, 525), (604, 640), (640, 720), (672, 790)]
    top = [(x, y - 32 * max(0.0, (470 - y) / 290)) for x, y in CAP]
    back = [(700, 870), (660, 830), (610, 880), (566, 800), (520, 850), (505, 720), (498, 610)]
    out = fill(smooth(back + top[2:-1] + [(1142, 412)] + front))
    for (a, b, p, bend) in [((640, 800), (690, 800), (700, 905), 6), ((585, 790), (635, 800), (618, 915), -4),
                            ((530, 760), (580, 780), (548, 890), -10)]:
        out += tip(a, b, p, bend)
    out += lobes([(545, 340), (620, 248), (740, 182), (880, 152), (1020, 165), (1120, 220), (1160, 300)], 26, 40, 41, inset=0.5)
    return out


@hair('curly-mullet', 'Mulet bouclé')
def curly_mullet():
    top = [(x, y - 25 * max(0.0, (470 - y) / 290)) for x, y in CAP]
    body = [(690, 820), (630, 840), (560, 790), (520, 690)] + top[3:-1] + [(1150, 400)] + FRONT[1:-4] + \
           [(640, 512), (612, 500), (594, 525), (606, 640), (650, 720)]
    out = fill(smooth(body))
    out += lobes([(700, 860), (610, 870), (540, 800), (505, 690), (498, 560), (515, 430), (560, 320), (640, 235), (760, 172),
                  (890, 148), (1020, 160), (1120, 215), (1170, 300), (1172, 390)], 32, 52, 51, inset=0.45)
    out += lobes([(1130, 392), (1050, 380), (970, 370), (890, 372), (810, 384), (745, 404), (700, 440)], 22, 34, 52, inset=0.45)
    return out


@hair('korean-perm', 'Frange ondulée')
def korean_perm():
    # Volume souple et frange en vagues qui couvre le front.
    shape = cap_shape(48, [(1150, 470), (1112, 452), (1070, 470), (1025, 446), (975, 466), (925, 440), (875, 462),
                           (825, 438), (778, 458), (735, 440), (700, 478), (676, 530), (660, 548), (640, 512),
                           (612, 500), (585, 515), (575, 562)])
    out = fill(smooth(shape))
    out += lobes([(540, 360), (610, 250), (730, 170), (880, 132), (1030, 148), (1130, 210), (1180, 300)], 40, 56, 61, inset=0.55)
    for x, y in [(1100, 452), (1000, 450), (900, 448), (800, 446), (720, 460)]:
        out += circle(x, y, 26)
    return out


@hair('undercut', 'Undercut')
def undercut():
    # Grande mèche plaquée en arrière, côtés rasés.
    shape = [(560, 470), (544, 392), (566, 300), (630, 222), (730, 158), (850, 128), (975, 130), (1080, 160), (1150, 210),
             (1188, 262), (1170, 300), (1130, 318), (1080, 334), (1020, 332), (950, 336), (870, 346), (790, 370),
             (722, 408), (672, 452), (626, 478)]
    out = fill(smooth(shape))
    out += strand([(1110, 230), (990, 200), (860, 210), (740, 250)], 16)
    return out


@hair('flat-top', 'Flat top')
def flat_top():
    shape = [(600, 560), (548, 520), (528, 430), (534, 320), (548, 222), (600, 186), (720, 176), (860, 170), (1000, 170),
             (1110, 180), (1138, 230), (1142, 330), (1130, 405), (1100, 400), (1060, 362), (985, 350), (900, 350),
             (815, 360), (745, 382), (695, 418), (664, 468), (654, 528), (640, 512), (612, 500), (588, 520)]
    out = fill(smooth(shape, t=0.35))
    return out


# ————— Cheveux crépus, frisés et tressés —————

@hair('tight-curls', 'Boucles serrées')
def tight_curls():
    out = fill(smooth(cap_shape(18)))
    out += lobes([(520, 470), (520, 370), (570, 285), (650, 222), (760, 180), (880, 162), (1000, 168), (1100, 210),
                  (1155, 290), (1160, 380)], 20, 30, 71, spacing=0.8, inset=0.5)
    out += lobes([(1122, 405), (1050, 376), (970, 360), (890, 360), (810, 370), (745, 392), (700, 428)], 16, 22, 72,
                 spacing=0.8, inset=0.5)
    return out


@hair('twists', 'Vanilles')
def twists():
    # Courtes vanilles : boudins épais faits de grains qui se chevauchent, serrés les uns contre les autres.
    out = fill(smooth(cap_shape(14)))
    rnd = random.Random(81)
    for ring, step, (lmin, lmax), r0 in (
        ([(540, 480), (540, 380), (590, 290), (680, 225), (800, 188), (930, 178), (1050, 196), (1125, 250), (1158, 330), (1146, 400)], 38, (30, 44), 25),
        ([(600, 420), (620, 330), (700, 262), (810, 226), (930, 218), (1040, 236), (1100, 290)], 42, (20, 30), 25),
    ):
        crest = catmull(ring, n=24, closed=False)
        for (x, y) in resample(crest, step):
            a = math.atan2(y - 560, x - 860)
            L = rnd.uniform(lmin, lmax)
            for k in range(3):
                t = k / 2
                r = r0 - 4 * t
                cx, cy = x + math.cos(a) * L * t, y + math.sin(a) * L * t
                out += ellipse(cx, cy, r * 1.1, r * 0.95, math.degrees(a) + (30 if k % 2 else -30))
    return out


@hair('waves', 'Waves')
def waves():
    shape = cap_shape(-4)
    out = fill(smooth(shape))
    # Ondulations : fines coupes blanches en vagues, comme un reflet.
    for r in (0.86, 0.72, 0.58):
        ring = [(860 + (x - 860) * r, 560 + (y - 560) * r) for x, y in CAP[2:-1]]
        pts = catmull(ring, n=12, closed=False)
        wav = []
        for i, (x, y) in enumerate(pts):
            a = math.atan2(y - 560, x - 860)
            off = 9 * math.sin(i * 0.32)
            wav.append((x + math.cos(a) * off, y + math.sin(a) * off))
        out += strand(wav[2:-2], 10)
    return out


@hair('cornrows', 'Nattes collées')
def cornrows():
    # Nattes plaquées : calotte noire, rangs séparés par de fines raies de crâne qui filent vers la nuque.
    out = fill(smooth(cap_shape(-2)))
    parts = [
        [(1066, 384), (1040, 300), (960, 238), (840, 214), (720, 236), (610, 300), (548, 400)],
        [(985, 362), (960, 292), (880, 255), (770, 258), (660, 300), (585, 380), (560, 470)],
        [(905, 358), (880, 305), (810, 285), (720, 300), (640, 350), (590, 430), (585, 520)],
        [(825, 366), (800, 330), (740, 322), (672, 352), (624, 410), (608, 488)],
    ]
    for prt in parts:
        out += strand(prt, 11)
    # Petites nattes qui pendent à la nuque.
    for (a, b, p) in [((548, 540), (580, 566), (560, 690)), ((588, 566), (620, 586), (612, 700)), ((516, 500), (546, 528), (512, 640))]:
        out += tip(a, b, p, bend=-4)
    return out


@hair('afro', 'Afro')
def afro():
    cx, cy = 830, 360
    base = [(cx + math.cos(a) * 320, cy + math.sin(a) * 270) for a in [math.radians(d) for d in range(150, 371, 12)]]
    body = base + [(1150, 440), (1112, 418)] + FRONT[1:] + [(560, 640), (505, 580)]
    out = fill(smooth(body))
    out += lobes(base, 42, 66, 91, spacing=0.75, inset=0.6)
    out += lobes([(1118, 408), (1040, 372), (960, 356), (880, 356), (800, 366), (735, 392), (690, 432)], 18, 26, 92, inset=0.5)
    return out


@hair('afro-puff', 'Afro puff')
def afro_puff():
    out = fill(smooth(cap_shape(-4)))
    puff = [(860 + math.cos(a) * 150, 128 + math.sin(a) * 118) for a in [math.radians(d) for d in range(0, 361, 15)]]
    out += fill(smooth(puff[:-1]))
    out += lobes(puff, 36, 56, 101, spacing=0.75, inset=0.5)
    out += strand([(700, 300), (790, 240), (900, 222)], 12)
    return out


@hair('top-bun', 'Chignon haut')
def top_bun():
    out = fill(smooth(cap_shape(-4)))
    bun = [(760, 160), (776, 92), (840, 48), (920, 48), (978, 92), (990, 160), (940, 205), (820, 205)]
    out += fill(smooth(bun))
    out += strand([(800, 120), (870, 86), (948, 110)], 12)
    out += strand([(720, 290), (820, 238), (940, 226)], 12)
    # Mèches libres sur la nuque et devant l'oreille.
    out += tip((560, 540), (592, 556), (566, 640), bend=-6)
    out += tip((650, 486), (676, 478), (668, 590), bend=4)
    return out


@hair('box-braids', 'Box braids')
def box_braids():
    # Longues tresses : deux masses pleines (derrière la tête, et sur l'épaule droite) divisées en tresses
    # par de fines lignes blanches, avec des pointes arrondies.
    out = ''
    back = [(560, 430), (530, 520), (512, 680), (500, 860), (496, 1040), (520, 1090), (690, 1090), (684, 940), (668, 760),
            (650, 620), (630, 520), (600, 470)]
    front = [(1112, 410), (1140, 470), (1150, 620), (1160, 800), (1170, 1010), (1196, 1050), (1226, 1040), (1222, 860),
             (1210, 640), (1190, 480), (1160, 400)]
    out += fill(smooth(back))
    out += fill(smooth(front))
    # Bouts des tresses.
    for x in (512, 548, 584, 620, 656):
        out += circle(x, 1092, 18)
    for x in (1180, 1210):
        out += circle(x, 1050, 16)
    out += fill(smooth(cap_shape(-4)))
    # Séparations entre tresses (et quelques croisements de mèches).
    for x0, x1 in ((548, 532), (584, 568), (620, 604), (650, 640)):
        out += strand([(x0 + 20, 560), (x0, 800), (x1, 1080)], 7)
    out += strand([(1172, 470), (1182, 760), (1196, 1040)], 7)
    rnd = random.Random(7)
    for x in (530, 566, 602, 636, 1166, 1200):
        y = 600 + rnd.uniform(0, 60)
        while y < (1030 if x < 1000 else 990):
            out += f'<path d="M{P(x - 10, y)}L{P(x + 10, y + 12)}" stroke="{WHITE}" stroke-width="4" stroke-linecap="round"/>'
            y += 56
    # Raie au milieu et départ des tresses.
    out += strand([(905, 185), (910, 270), (905, 350)], 12)
    out += strand([(905, 250), (1000, 270), (1080, 330)], 8)
    out += strand([(895, 250), (790, 270), (700, 330)], 8)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for name in os.listdir(OUT):
        if name.endswith('.svg'):
            os.remove(os.path.join(OUT, name))
    for name, fn in HAIRS.items():
        with open(os.path.join(OUT, f'{name}.svg'), 'w') as fh:
            fh.write(svg(fn(), name))
    print(len(HAIRS), 'coiffures écrites dans', OUT)


if __name__ == '__main__':
    main()
