"""Coiffures ajoutées à Liberate, dessinées dans le style Notionists (aplats noirs, traits blancs).

Création originale (pas de tracé d'images existantes). Chaque coiffure est écrite comme une pièce du pack :
un SVG de 1059 x 993 posé en (266, 5) sur la toile de l'avatar. Les coordonnées ci-dessous sont celles de la
toile (1744 x 1561) ; elles sont décalées à l'écriture.

Usage : python3 extra_hair.py  (écrit extra-hair/*.svg)
"""
import math, os

OX, OY = 266, 5
OUT = os.path.join(os.path.dirname(__file__), 'extra-hair')
BLACK = '#000000'
WHITE = '#FFFFFF'


def f(v):
    return ('%.1f' % v).rstrip('0').rstrip('.')


def P(x, y):
    return f'{f(x - OX)} {f(y - OY)}'


def smooth(pts, closed=True, t=0.5):
    """Courbe lisse (Catmull-Rom → Bézier) passant par les points."""
    n = len(pts)
    seg = range(n) if closed else range(n - 1)
    d = f'M{P(*pts[0])}'
    for i in seg:
        p0 = pts[(i - 1) % n] if closed or i > 0 else pts[i]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed or i + 2 < n else pts[(i + 1) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3)
        c2 = (p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3)
        d += f'C{P(*c1)} {P(*c2)} {P(*p2)}'
    return d + ('Z' if closed else '')


def resample(pts, step):
    """Points régulièrement espacés le long d'une polyligne."""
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
    if math.dist(out[-1], pts[-1]) > step * 0.3:
        out.append(pts[-1])
    return out


def curve_pts(pts, n=24, closed=False):
    """Échantillonne la courbe lisse en points (pour poser des boucles dessus)."""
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
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            res.append((x, y))
    if not closed:
        res.append(pts[-1])
    return res


def bumpy(pts, step=46, bulge=0.55, closed=True):
    """Contour en festons (boucles) : chaque segment devient un arc bombé vers l'extérieur (sens horaire)."""
    path = curve_pts(pts, closed=closed)
    if closed:
        path = path + [path[0]]
    q = resample(path, step)
    d = f'M{P(*q[0])}'
    for a, b in zip(q, q[1:]):
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        nx, ny = dy / L, -dx / L  # normale à gauche du sens de parcours = extérieur pour un tracé horaire
        c = (mx + nx * L * bulge, my + ny * L * bulge)
        d += f'Q{P(*c)} {P(*b)}'
    return d + ('Z' if closed else '')


def bumpy_shape(edge, back, step=46, bulge=0.55):
    """Forme fermée : bord extérieur en boucles (edge, sens horaire), puis retour lisse par les points « back »."""
    d = bumpy(edge, step=step, bulge=bulge, closed=False)
    ret = curve_pts([edge[-1]] + back + [edge[0]], n=10)
    for x, y in ret[1:]:
        d += f'L{P(x, y)}'
    return d + 'Z'


def path(d, fill=BLACK, extra=''):
    return f'<path d="{d}" fill="{fill}"{extra}/>'


def strokes(lines, width=9, color=WHITE):
    """Mèches : traits blancs arrondis."""
    return ''.join(f'<path d="{smooth(l, closed=False)}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>' for l in lines)


def svg(body, title):
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg width="1059px" height="993px" viewBox="0 0 1059 993" xmlns="http://www.w3.org/2000/svg">'
        f'<title>Hair/{title}</title><g fill="none" fill-rule="evenodd">{body}</g></svg>\n'
    )


# ————— Repères de la tête (toile) —————
# Contour d'une coupe rase, dans le sens horaire depuis la nuque (derrière l'oreille).
CROP = [(612, 612), (548, 590), (512, 520), (502, 440), (520, 360), (566, 290), (640, 238), (735, 202), (840, 183),
        (945, 182), (1040, 200), (1112, 240), (1150, 300), (1158, 370), (1140, 430)]
# Ligne du front et des tempes (de la tempe droite vers l'oreille), là où les cheveux s'arrêtent.
HAIRLINE = [(1112, 420), (1060, 372), (985, 352), (900, 350), (815, 360), (745, 382), (695, 418), (664, 468), (654, 528),
            (640, 512), (612, 500), (585, 515), (575, 560)]


def scale(pts, s, c=(840, 470)):
    return [(c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s) for x, y in pts]


def lift(pts, dy_top, y_ref=470):
    """Monte le haut de la coiffure (volume), sans bouger le bas."""
    out = []
    for x, y in pts:
        k = max(0.0, (y_ref - y) / (y_ref - 180))
        out.append((x, y - dy_top * k))
    return out


HAIRS = {}
# Noms affichés dans l'éditeur, dans l'ordre.
LABELS = {
    'french-crop': 'Coupe courte', 'texture-crop': 'Crop bouclé', 'curtain': 'Raie au milieu', 'mullet': 'Mulet',
    'curly-mullet': 'Mulet bouclé', 'korean-perm': 'Frange ondulée', 'undercut': 'Undercut', 'flat-top': 'Flat top',
    'tight-curls': 'Boucles serrées', 'twists': 'Vanilles', 'waves': 'Waves', 'cornrows': 'Nattes collées',
    'afro': 'Afro', 'afro-puff': 'Afro puff', 'top-bun': 'Chignon haut', 'box-braids': 'Box braids',
}


def hair(name):
    def deco(fn):
        HAIRS[name] = fn
        return fn
    return deco


@hair('french-crop')
def french_crop():
    top = lift(CROP, 25)
    fringe = [(1120, 410), (1050, 392), (980, 400), (905, 392), (830, 402), (760, 396), (705, 420), (668, 470), (656, 530)]
    shape = smooth(top[:-1] + [(1140, 400)] + fringe + HAIRLINE[-4:], closed=True)
    lines = [[(760, 300), (830, 260), (920, 245)], [(980, 280), (1050, 300)], [(700, 330), (740, 300)]]
    return path(shape) + strokes(lines, 8)


@hair('texture-crop')
def texture_crop():
    top = lift(CROP, 45)
    fringe = [(1125, 405), (1060, 420), (990, 410), (920, 425), (850, 410), (780, 422), (715, 430), (672, 480), (658, 530)]
    body = bumpy_shape(top[1:-1] + [(1145, 395)], fringe + HAIRLINE[-4:] + [top[0]], step=58, bulge=0.5)
    curls = ''.join(
        f'<path d="M{P(x - 14, y + 6)}Q{P(x, y - 16)} {P(x + 14, y + 6)}" fill="none" stroke="{WHITE}" stroke-width="7" stroke-linecap="round"/>'
        for x, y in [(760, 300), (850, 270), (940, 265), (1030, 290), (810, 350), (900, 330), (990, 345), (700, 360)]
    )
    return path(body) + curls


@hair('curtain')
def curtain():
    top = lift(CROP, 40)
    left_curtain = [(890, 300), (820, 330), (760, 380), (720, 440), (700, 500), (690, 545)]
    right_curtain = [(1130, 520), (1125, 460), (1095, 395), (1040, 345), (960, 315), (895, 300)]
    back = [(600, 700), (545, 660), (510, 580)]
    shape = smooth(back + top[2:-1] + [(1165, 380), (1160, 470)] + right_curtain + left_curtain + [(665, 540), (650, 515), (612, 500), (585, 520), (585, 620)], closed=True)
    lines = [[(893, 220), (893, 300)], [(840, 290), (770, 350), (735, 420)], [(950, 300), (1050, 340), (1100, 420)]]
    return path(shape) + strokes(lines, 8)


@hair('mullet')
def mullet():
    top = lift(CROP, 30)
    fringe = [(1120, 405), (1045, 380), (965, 385), (885, 378), (805, 392), (740, 405), (690, 440), (662, 500), (656, 540)]
    back = [(705, 880), (668, 845), (630, 890), (590, 840), (548, 872), (520, 770), (500, 650)]
    shape = smooth(back + top[2:-1] + [(1145, 395)] + fringe + [(640, 512), (612, 500), (592, 525), (612, 650), (668, 725), (700, 810)], closed=True)
    lines = [[(720, 300), (820, 255), (930, 245)], [(560, 520), (565, 640), (590, 740)], [(980, 290), (1070, 320)]]
    return path(shape) + strokes(lines, 8)


@hair('curly-mullet')
def curly_mullet():
    top = lift(CROP, 55)
    outline = [(700, 840)] + [(640, 860), (580, 820), (535, 730), (505, 630)] + top[3:-1] + [(1160, 390)]
    fringe = [(1130, 410), (1060, 425), (990, 410), (920, 428), (850, 412), (780, 430), (715, 440), (675, 490), (660, 540)]
    inner = [(640, 512), (612, 500), (592, 525), (605, 650), (660, 720), (690, 800)]
    body = bumpy_shape(outline, fringe + inner, step=60, bulge=0.5)
    curls = ''.join(
        f'<path d="M{P(x - 13, y + 5)}Q{P(x, y - 15)} {P(x + 13, y + 5)}" fill="none" stroke="{WHITE}" stroke-width="7" stroke-linecap="round"/>'
        for x, y in [(760, 290), (860, 260), (960, 262), (1050, 300), (580, 560), (560, 680), (620, 780), (830, 340), (930, 345)]
    )
    return path(body) + curls


@hair('korean-perm')
def korean_perm():
    top = lift(CROP, 60)
    fringe = [(1150, 470), (1110, 450), (1075, 470), (1040, 440), (990, 465), (945, 432), (895, 462), (850, 430), (800, 455), (760, 425), (715, 455), (685, 500), (668, 545)]
    shape = smooth(top[1:-1] + [(1170, 380), (1172, 450)] + fringe + [(645, 520), (612, 505), (588, 525), (575, 600)], closed=True)
    waves = [[(760, 330), (800, 300), (850, 310), (890, 280)], [(930, 300), (980, 280), (1030, 300)], [(1080, 340), (1120, 380)], [(700, 360), (730, 330)]]
    return path(shape) + strokes(waves, 8)


@hair('undercut')
def undercut():
    # Dessus long plaqué vers l'arrière, côtés rasés (rien sur les tempes).
    shape = smooth([(560, 470), (548, 400), (575, 300), (650, 220), (760, 160), (880, 140), (1000, 150), (1100, 190), (1160, 260),
                    (1150, 330), (1100, 345), (1030, 330), (950, 330), (860, 340), (770, 365), (700, 410), (660, 460), (620, 480)], closed=True)
    lines = [[(1080, 230), (960, 200), (840, 205), (720, 245), (630, 320)], [(1050, 290), (930, 270), (800, 290), (690, 350)]]
    return path(shape) + strokes(lines, 9)


@hair('flat-top')
def flat_top():
    shape = smooth([(600, 560), (548, 520), (530, 430), (540, 330), (560, 200), (700, 180), (850, 172), (1000, 172), (1120, 182),
                    (1140, 260), (1140, 360), (1118, 410), (1060, 360), (960, 352), (860, 355), (770, 372), (705, 405), (668, 460),
                    (655, 525), (640, 512), (612, 500), (588, 520)], closed=True, t=0.35)
    lines = [[(620, 205), (1080, 200)]]
    return path(shape) + strokes(lines, 8)


@hair('twists')
def twists():
    top = lift(CROP, 30)
    body = smooth(top[:-1] + [(1140, 400), (1100, 395)] + HAIRLINE[1:], closed=True)
    out = path(body)
    # Vanilles courtes : boudins serrés, arrondis, dressés sur le dessus.
    crest = curve_pts(top[2:-1], n=30)
    for i, (x, y) in enumerate(resample(crest, 38)):
        a = math.atan2(y - 560, x - 850)
        L = 34 + (i % 2) * 10
        w = 21
        ex, ey = x + math.cos(a) * L, y + math.sin(a) * L
        nx, ny = -math.sin(a) * w, math.cos(a) * w
        tip = (ex + math.cos(a) * w, ey + math.sin(a) * w)
        d = f'M{P(x + nx, y + ny)}L{P(ex + nx, ey + ny)}Q{P(tip[0] + nx, tip[1] + ny)} {P(*tip)}Q{P(tip[0] - nx, tip[1] - ny)} {P(ex - nx, ey - ny)}L{P(x - nx, y - ny)}Z'
        out += path(d)
        for k in (0.35, 0.75):
            mx, my = x + math.cos(a) * L * k, y + math.sin(a) * L * k
            out += f'<path d="M{P(mx + nx * 0.75, my + ny * 0.75)}L{P(mx - nx * 0.75 + math.cos(a) * 9, my - ny * 0.75 + math.sin(a) * 9)}" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>'
    return out


@hair('waves')
def waves():
    cap = scale(CROP, 0.97)
    body = smooth(cap[:-1] + [(1128, 410)] + HAIRLINE[1:], closed=True)
    out = path(body)
    # Ondulations concentriques.
    for k, r in enumerate([0.88, 0.76, 0.64, 0.52]):
        ring = scale(CROP[2:-1], r, c=(840, 520))
        pts = curve_pts(ring, n=16)
        q = resample(pts, 34)
        d = f'M{P(*q[0])}'
        for i, (a, b) in enumerate(zip(q, q[1:])):
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            dx, dy = b[0] - a[0], b[1] - a[1]
            L = math.hypot(dx, dy) or 1
            s = 9 if i % 2 else -9
            d += f'Q{P(mx + dy / L * s, my - dx / L * s)} {P(*b)}'
        out += f'<path d="{d}" fill="none" stroke="{WHITE}" stroke-width="7" stroke-linecap="round"/>'
    return out


@hair('cornrows')
def cornrows():
    cap = scale(CROP, 0.97)
    body = smooth(cap[:-1] + [(1128, 410)] + HAIRLINE[1:], closed=True)
    out = path(body) + f'<clipPath id="cut"><path d="{body}"/></clipPath><g clip-path="url(#cut)">'
    # Nattes collées : traits blancs du front vers la nuque, avec de petites encoches.
    starts = [(1080, 380), (1000, 360), (920, 356), (840, 362), (765, 380), (705, 415)]
    for i, (sx, sy) in enumerate(starts):
        line = [(sx, sy), (sx - 60 - i * 10, sy - 120 + i * 18), (sx - 200 - i * 22, sy - 120 + i * 40), (560 + i * 6, 430 + i * 22)]
        out += f'<path d="{smooth(line, closed=False)}" fill="none" stroke="{WHITE}" stroke-width="6" stroke-linecap="round"/>'
        for (x, y) in resample(curve_pts(line, n=12), 34)[1:-1]:
            out += f'<path d="M{P(x - 8, y - 6)}L{P(x + 8, y + 6)}" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>'
    return out + '</g>'


@hair('tight-curls')
def tight_curls():
    top = lift(CROP, 35)
    out = path(bumpy_shape(top[1:-1] + [(1150, 395)], [(1100, 392)] + HAIRLINE[1:] + [top[0]], step=40, bulge=0.6))
    for (x, y) in [(720, 300), (790, 270), (870, 250), (950, 250), (1030, 270), (1090, 320), (760, 340), (850, 320), (940, 315), (1020, 340), (650, 360), (600, 450)]:
        out += f'<path d="M{P(x - 10, y + 4)}Q{P(x, y - 12)} {P(x + 10, y + 4)}" fill="none" stroke="{WHITE}" stroke-width="6" stroke-linecap="round"/>'
    return out


@hair('afro')
def afro():
    cx, cy, R = 820, 330, 330
    ring = [(cx + math.cos(a) * R * 1.05, cy + math.sin(a) * R * 0.92) for a in [math.radians(d) for d in range(150, 390, 15)]]
    out = path(bumpy_shape(ring, [(1150, 470), (1112, 420)] + HAIRLINE[1:] + [(560, 620), (500, 560)], step=62, bulge=0.55))
    for (x, y) in [(640, 200), (760, 120), (900, 100), (1030, 140), (1110, 230), (560, 330), (700, 280), (980, 230)]:
        out += f'<path d="M{P(x - 12, y + 5)}Q{P(x, y - 14)} {P(x + 12, y + 5)}" fill="none" stroke="{WHITE}" stroke-width="7" stroke-linecap="round"/>'
    return out


@hair('afro-puff')
def afro_puff():
    cap = scale(CROP, 0.97)
    body = smooth(cap[:-1] + [(1128, 410)] + HAIRLINE[1:], closed=True)
    cx, cy, R = 860, 120, 120
    ring = [(cx + math.cos(a) * R * 1.15, cy + math.sin(a) * R) for a in [math.radians(d) for d in range(0, 360, 20)]]
    puff = bumpy(ring, step=52, bulge=0.55, closed=True)
    out = path(smooth(ring, closed=True)) + path(puff) + path(body)
    out += strokes([[(780, 250), (860, 205), (950, 210)], [(1000, 260), (1080, 320)], [(700, 300), (640, 360)]], 7)
    for (x, y) in [(820, 80), (900, 70), (860, 140), (790, 140), (940, 130)]:
        out += f'<path d="M{P(x - 11, y + 4)}Q{P(x, y - 13)} {P(x + 11, y + 4)}" fill="none" stroke="{WHITE}" stroke-width="6" stroke-linecap="round"/>'
    return out


@hair('box-braids')
def box_braids():
    cap = scale(CROP, 0.98)
    body = smooth(cap[:-1] + [(1132, 410)] + HAIRLINE[1:], closed=True)
    out = ''
    # Tresses longues : derrière (à gauche) et sur l'épaule droite.
    def braid(x0, y0, x1, y1, w=26):
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy)
        nx, ny = -dy / L * w / 2, dx / L * w / 2
        d = f'M{P(x0 + nx, y0 + ny)}L{P(x1 + nx, y1 + ny)}Q{P(x1 + dx / L * 14, y1 + dy / L * 14)} {P(x1 - nx, y1 - ny)}L{P(x0 - nx, y0 - ny)}Z'
        s = path(d)
        for k in range(1, int(L // 30)):
            t = k * 30 / L
            px, py = x0 + dx * t, y0 + dy * t
            s += f'<path d="M{P(px + nx * 0.9, py + ny * 0.9)}L{P(px - nx * 0.9 + dx / L * 10, py - ny * 0.9 + dy / L * 10)}" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>'
        return s
    for i, x in enumerate(range(500, 650, 30)):
        out += braid(x + 20, 430 + i * 10, x - 10 + i * 6, 1080)
    for i, x in enumerate(range(1100, 1200, 30)):
        out += braid(x, 400 + i * 12, x + 10 + i * 8, 1060)
    out += path(body)
    out += strokes([[(905, 350), (900, 190)]], 8)
    for y in range(220, 350, 45):
        out += strokes([[(905, y), (1040, y + 40)], [(895, y), (740, y + 60)]], 5)
    return out


@hair('top-bun')
def top_bun():
    cap = scale(CROP, 0.97)
    body = smooth(cap[:-1] + [(1128, 410)] + HAIRLINE[1:], closed=True)
    bun = smooth([(760, 150), (790, 70), (870, 40), (950, 70), (975, 150), (930, 195), (820, 195)], closed=True)
    out = path(bun) + path(body)
    out += strokes([[(800, 110), (870, 80), (930, 110)], [(780, 260), (880, 225), (990, 240)], [(700, 320), (650, 400)]], 7)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, fn in HAIRS.items():
        with open(os.path.join(OUT, f'{name}.svg'), 'w') as fh:
            fh.write(svg(fn(), name))
    print(len(HAIRS), 'coiffures écrites dans', OUT)


if __name__ == '__main__':
    main()
