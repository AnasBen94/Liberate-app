import json
data = json.load(open('dedup.json'))
LIGHT = {'#F4AF9F': 'S', '#F6928A': 'S2', '#F87675': 'S3', '#F7A29C': 'S4'}
DARK = {'#D77D41': 'S', '#B5612A': 'S2', '#D2988B': 'S5'}
TOK = {**LIGHT, **DARK}
OVR = {}  # corrections : voir SPEC dans build_pack.py

def face_info(a):
    sh = a['s']
    best = None
    for j, s in enumerate(sh):
        x0, y0, x1, y1 = s['bb']; w, h = x1 - x0, y1 - y0
        if s['f'] in ('#F4AF9F', '#D77D41') and 74 <= w <= 88 and h >= 55:
            if best is None or h > best[1]: best = (j, h)
    j = best[0]; x0, y0, x1, y1 = sh[j]['bb']
    full = y1 - y0 >= 100
    fy = y0 if (full or y0 < 45) else y1 - 108
    return j, x0, fy

def classify(n, a):
    sh = a['s']
    F, fx, fy = face_info(a)
    R = [None] * len(sh)
    mouth = [j for j, s in enumerate(sh) if s.get('k') == 'm']
    for j, s in enumerate(sh):
        x0, y0, x1, y1 = s['bb']; w, h = x1 - x0, y1 - y0; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        ry = cy - fy  # position verticale relative au haut du visage
        t = TOK.get(s['f'])
        if s.get('k') == 'e': R[j] = 'e'; continue
        if s.get('k') == 'm': R[j] = 'm'; continue
        if j == F: R[j] = 'face'; continue
        if t and 25 <= w <= 34 and 25 <= h <= 34 and (cx < 80 or cx > 120): R[j] = 'ear'; continue
        if t in ('S', 'S2') and 33 <= w <= 42 and 50 <= h <= 60 and abs(cx - 100) < 6: R[j] = 'neck'; continue
        if t and w <= 20 and h <= 26 and abs(cx - 100) < 6 and 45 <= ry <= 70: R[j] = 'nose'; continue
        if t == 'S' and 74 <= w <= 88 and h >= 40 and abs(cx - 100) < 6 and j != F and y0 < fy + 60: R[j] = 'face'; continue
        if y0 >= 112 and (j < F or y0 >= 140): R[j] = 'body'; continue
        if j > F and 25 <= ry <= 70 and h <= 45 and w >= 40: R[j] = 'gl'; continue
    frames = [sh[j]['bb'] for j in range(len(sh)) if R[j] == 'gl']
    if frames:
        box = [min(b[0] for b in frames), min(b[1] for b in frames), max(b[2] for b in frames), max(b[3] for b in frames)]
        for j, s in enumerate(sh):
            b = s['bb']
            if R[j] is None and j > F and b[0] >= box[0] - 3 and b[1] >= box[1] - 3 and b[2] <= box[2] + 3 and b[3] <= box[3] + 3: R[j] = 'gl'
    for j, s in enumerate(sh):
        if R[j] is not None: continue
        x0, y0, x1, y1 = s['bb']; w = x1 - x0; cy = (y0 + y1) / 2; ry = cy - fy
        if j > F and 60 <= ry <= 140 and y1 >= fy + 85 and w >= 28:
            R[j] = 'st' if mouth and j > max(mouth) else 'bd'
        elif j > F and 20 <= ry <= 42 and w <= 34 and (y1 - y0) <= 14: R[j] = 'br'
        else: R[j] = 'hb' if j < F else 'hf'
    for j, r in OVR.get(str(n), {}).items(): R[int(j)] = r
    return dict(F=F, fx=fx, fy=fy, roles=R)

if __name__ == '__main__':
    out = []
    for n, a in enumerate(data, 1):
        c = classify(n, a); out.append(c)
        print(n, f"F{c['F']} fx{c['fx']:.0f} fy{c['fy']:.0f}", ' '.join(f'{j}:{r}' for j, r in enumerate(c['roles'])))
    json.dump(out, open('roles.json', 'w'))
