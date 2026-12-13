/**
 * Avatars personnalisables (façon Duolingo), dessinés uniquement avec le pack « Notionists » de Zoish
 * (licence CC0 1.0) : traits noirs, aplats blancs, sur un fond pastel. Chaque pièce (coiffure, yeux et lunettes,
 * sourcils, bouche, nez, barbe, tenue, casquette, geste) se combine avec les autres.
 * Fonctions pures : la config donne un SVG, dessiné par <AvatarView />. Certains objets se débloquent avec le niveau.
 */

import { NOTIONISTS } from './notionists';

export const INK = '#1E1F22';

/** Fonds pastel (le dessin est en noir et blanc : pas de fond trop sombre). */
export const BG_COLORS = ['#C3B3FF', '#FDD9B4', '#B5F2C8', '#B8E6F7', '#FBE58C', '#FFB8C2', '#D6E0EA', '#E6D2FF', '#FFD8A8', '#C9F0E4'];

export interface AvatarConfig {
  hair: string;
  eyes: string;
  brows: string;
  lips: string;
  nose: string;
  beard: string;
  body: string;
  accessory: string;
  gesture: string;
  /** Expression du visage (façon emoji) : change yeux, sourcils et bouche d'un coup. */
  expression: string;
  bg: number;
}

export interface Option<T> {
  value: T;
  label: string;
  /** Niveau à atteindre pour débloquer. */
  level?: number;
}

export type CategoryId = keyof AvatarConfig;

export interface Category {
  id: CategoryId;
  label: string;
  /** Couleurs : pastilles ; objets : vignettes de l'avatar. */
  kind: 'color' | 'item';
  /** Vignettes cadrées sur le visage (petits détails) plutôt que sur le buste. */
  face?: boolean;
  options: Option<string | number>[];
}

export const NONE = '0';

type Layer = 'hair' | 'eyes' | 'brows' | 'lips' | 'nose' | 'beard' | 'body' | 'accessories' | 'gesture';
const ids = (layer: Layer) => NOTIONISTS[layer].items.map((i) => i.id);

/** Les derniers objets d'une liste se débloquent un par un, du niveau 2 au niveau 10. */
function items(layer: Layer, label: string, free: number, opts: { none?: string; noneFirst?: boolean } = {}): Option<string>[] {
  const all = ids(layer);
  const locked = all.slice(free);
  const out: Option<string>[] = all.map((id, i) => {
    const k = i - free;
    const level = k >= 0 ? 2 + Math.floor((k * 9) / Math.max(1, locked.length)) : undefined;
    return { value: id, label: `${label} ${i + 1}`, ...(level ? { level: Math.min(10, level) } : {}) };
  });
  return opts.none ? [{ value: NONE, label: opts.none }, ...out] : out;
}

/** Dans le pack, les yeux et les lunettes forment une seule pièce : yeux nus d'abord, lunettes ensuite,
 * lunettes de soleil à débloquer. */
const BARE_EYES = ['31', '29', '27', '30', '28'];
const SUNGLASSES = ['1', '2', '9', '10', '11', '12', '19', '20'];
function eyeOptions(): Option<string>[] {
  const all = ids('eyes');
  const glasses = all.filter((id) => !BARE_EYES.includes(id) && !SUNGLASSES.includes(id));
  return [
    ...BARE_EYES.map((id, i) => ({ value: id, label: `Yeux ${i + 1}` })),
    ...glasses.map((id, i) => ({ value: id, label: `Lunettes ${i + 1}` })),
    ...SUNGLASSES.map((id, i) => ({ value: id, label: `Lunettes de soleil ${i + 1}`, level: 2 + i })),
  ];
}

/** Bouches gardées : une sélection courte de styles classiques (lèvres, neutre, sourires, bouche entrouverte). */
export const CLASSIC_LIPS = ['1', '22', '3', '4', '14', '25', '7'];
/** Les autres bouches du pack sont écartées (traits de côté, grimaces, langue, dents, doublons…). */
export const ODD_LIPS = Array.from({ length: 30 }, (_, i) => String(i + 1)).filter((id) => !CLASSIC_LIPS.includes(id));
const lipsOptions = (): Option<string>[] => CLASSIC_LIPS.map((id, i) => ({ value: id, label: `Bouche ${i + 1}` }));

// ————— Expressions —————

type CustomEyes = 'happy' | 'wink' | 'hearts';
type Extra = 'blush' | 'tear' | 'sweat';

export interface Expression {
  id: string;
  label: string;
  level?: number;
  /** Yeux du pack (yeux nus) ou dessinés dans le même trait : rieurs, clin d'œil, cœurs. */
  eyes?: string;
  custom?: CustomEyes;
  brows?: string;
  lips?: string;
  /** Bouche retournée (sourire → moue triste). */
  flip?: boolean;
  extras?: Extra[];
}

/**
 * Expressions inspirées des avatars-emoji, dessinées dans le trait Notionists : chaque expression combine des pièces
 * du pack (yeux, sourcils, bouche) et, au besoin, quelques traits dessinés à la même épaisseur.
 */
export const EXPRESSIONS: Expression[] = [
  { id: 'content', label: 'Content', brows: '1', lips: '22' },
  { id: 'rire', label: 'Rire', custom: 'happy', brows: '12', lips: '25' },
  { id: 'clin', label: 'Clin d’œil', custom: 'wink', brows: '1', lips: '14' },
  { id: 'surpris', label: 'Surpris', eyes: '31', brows: '12', lips: '29' },
  { id: 'pensif', label: 'Pensif', eyes: '27', brows: '10', lips: '4' },
  { id: 'gene', label: 'Gêné', eyes: '29', brows: '6', lips: '22', extras: ['blush', 'sweat'] },
  { id: 'triste', label: 'Triste', eyes: '31', brows: '13', lips: '22', flip: true, extras: ['tear'] },
  { id: 'fache', label: 'Fâché', eyes: '31', brows: '2', lips: '22', flip: true },
  { id: 'fatigue', label: 'Fatigué', eyes: '28', brows: '6', lips: '4' },
  { id: 'amoureux', label: 'Amoureux', custom: 'hearts', brows: '1', lips: '3', extras: ['blush'], level: 3 },
  { id: 'cool', label: 'Cool', eyes: '1', brows: NONE, lips: '14', level: 5 },
];

/** Centres des yeux du visage de référence, sur la toile du pack. */
const EYE_L: [number, number] = [843, 562];
const EYE_R: [number, number] = [1041, 568];
const STROKE = 'fill="none" stroke="#000000" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"';

const heart = ([x, y]: [number, number], r: number) =>
  `<path fill="#000000" d="M${x} ${y + r * 0.95}C${x - r * 1.5} ${y - r * 0.1} ${x - r * 0.95} ${y - r * 1.25} ${x} ${y - r * 0.45}C${x + r * 0.95} ${y - r * 1.25} ${x + r * 1.5} ${y - r * 0.1} ${x} ${y + r * 0.95}Z"/>`;

function customEyes(kind: CustomEyes): string {
  const [lx, ly] = EYE_L;
  const [rx, ry] = EYE_R;
  if (kind === 'happy') return `<path ${STROKE} d="M${lx - 24} ${ly + 14}Q${lx} ${ly - 30} ${lx + 24} ${ly + 14}M${rx - 24} ${ry + 14}Q${rx} ${ry - 30} ${rx + 24} ${ry + 14}"/>`;
  if (kind === 'wink') return `<ellipse fill="#000000" cx="${lx}" cy="${ly}" rx="19" ry="30"/><path ${STROKE} d="M${rx - 24} ${ry}Q${rx} ${ry + 20} ${rx + 24} ${ry}"/>`;
  return heart(EYE_L, 40) + heart(EYE_R, 37);
}

function extrasOf(list: Extra[]): string {
  let out = '';
  for (const e of list) {
    if (e === 'blush') {
      // Joues : petites hachures, comme les ombres du pack.
      const hatch = (x: number, y: number) => [0, 1, 2].map((i) => `M${x + i * 17} ${y + 18}L${x + i * 17 + 10} ${y}`).join('');
      out += `<path ${STROKE.replace('13', '9')} d="${hatch(EYE_L[0] - 52, EYE_L[1] + 62)}${hatch(EYE_R[0] + 2, EYE_R[1] + 60)}"/>`;
    } else if (e === 'tear') {
      const [x, y] = [EYE_R[0] + 6, EYE_R[1] + 50];
      out += `<path fill="#FFFFFF" stroke="#000000" stroke-width="10" stroke-linejoin="round" d="M${x} ${y}C${x - 14} ${y + 22} ${x - 16} ${y + 38} ${x} ${y + 40}C${x + 16} ${y + 38} ${x + 14} ${y + 22} ${x} ${y}Z"/>`;
    } else {
      // Goutte de gêne sur la tempe.
      const [x, y] = [EYE_R[0] + 62, EYE_R[1] - 92];
      out += `<path fill="#FFFFFF" stroke="#000000" stroke-width="10" stroke-linejoin="round" d="M${x} ${y}C${x - 15} ${y + 24} ${x - 17} ${y + 42} ${x} ${y + 44}C${x + 17} ${y + 42} ${x + 15} ${y + 24} ${x} ${y}Z"/>`;
    }
  }
  return out;
}

/** Applique l'expression : yeux, sourcils et bouche remplacés (les lunettes de vue restent). */
function withExpression(cfg: AvatarConfig): { cfg: AvatarConfig; custom?: CustomEyes; flip: boolean; extras: string } {
  const e = EXPRESSIONS.find((x) => x.id === cfg.expression);
  if (!e) return { cfg, flip: false, extras: '' };
  const bare = BARE_EYES.includes(cfg.eyes);
  const out = { ...cfg };
  if (e.brows) out.brows = e.brows;
  if (e.lips) out.lips = e.lips;
  // Avec des lunettes, on garde les lunettes (et les yeux dedans) ; sauf « Cool », qui met des lunettes de soleil.
  if (e.eyes && (bare || e.id === 'cool')) out.eyes = e.eyes;
  return { cfg: out, custom: bare ? e.custom : undefined, flip: !!e.flip, extras: extrasOf(e.extras ?? []) };
}

const GESTURE_LABELS: Record<string, string> = {
  '1': 'Téléphone', '2': 'Main', '3': 'OK', '4': 'Doigt levé', '5': 'OK bras long', '7': 'Doigt bras long', '9': 'Coucou', '10': 'Coucou à deux mains', '11': 'Coucou et OK', '12': 'Coucou et doigt',
};

export const CATEGORIES: Category[] = [
  { id: 'hair', label: 'Coiffure', kind: 'item', options: items('hair', 'Coiffure', 44, { none: 'Crâne rasé' }) },
  { id: 'eyes', label: 'Yeux', kind: 'item', face: true, options: eyeOptions() },
  { id: 'brows', label: 'Sourcils', kind: 'item', face: true, options: items('brows', 'Sourcils', 13, { none: 'Aucun' }) },
  { id: 'expression', label: 'Expression', kind: 'item', face: true, options: [{ value: NONE, label: 'Normale' }, ...EXPRESSIONS.map((e) => ({ value: e.id, label: e.label, ...(e.level ? { level: e.level } : {}) }))] },
  { id: 'lips', label: 'Bouche', kind: 'item', face: true, options: lipsOptions() },
  { id: 'nose', label: 'Nez', kind: 'item', face: true, options: items('nose', 'Nez', 20) },
  { id: 'beard', label: 'Barbe', kind: 'item', face: true, options: items('beard', 'Barbe', 12, { none: 'Aucune' }) },
  { id: 'body', label: 'Tenue', kind: 'item', options: items('body', 'Tenue', 40) },
  { id: 'accessory', label: 'Casquette', kind: 'item', options: [{ value: NONE, label: 'Aucune' }, { value: ids('accessories')[0], label: 'Casquette', level: 3 }] },
  {
    id: 'gesture',
    label: 'Geste',
    kind: 'item',
    options: [{ value: NONE, label: 'Aucun' }, ...ids('gesture').map((id, i) => ({ value: id, label: GESTURE_LABELS[id] ?? `Geste ${i + 1}`, ...(i >= 2 ? { level: Math.min(10, 2 + i) } : {}) }))],
  },
  { id: 'bg', label: 'Fond', kind: 'color', options: BG_COLORS.map((_, i) => ({ value: i, label: ['Lavande', 'Pêche', 'Menthe', 'Ciel', 'Citron', 'Corail', 'Brume', 'Lilas', 'Abricot', 'Lagon'][i], ...(i >= 8 ? { level: i === 8 ? 5 : 8 } : {}) })) },
];

export const isLocked = (opt: Option<unknown>, level: number) => (opt.level ?? 1) > level;

/** Objets d'avatar débloqués pile à ce niveau (affichés sur l'écran de passage de niveau). */
export function unlocksAt(level: number): { category: string; label: string }[] {
  return CATEGORIES.flatMap((c) => c.options.filter((o) => o.level === level).map((o) => ({ category: c.label, label: o.label })));
}

/** Niveau qui débloque le prochain objet, s'il en reste. */
export function nextUnlock(level: number): number | null {
  const lv = CATEGORIES.flatMap((c) => c.options.map((o) => o.level ?? 1)).filter((l) => l > level);
  return lv.length ? Math.min(...lv) : null;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  hair: '1',
  eyes: '31',
  brows: '1',
  lips: '1',
  nose: '1',
  beard: NONE,
  body: '1',
  accessory: NONE,
  gesture: NONE,
  expression: NONE,
  bg: 0,
};

/** Petit générateur pseudo-aléatoire déterministe (même graine, même avatar). */
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Avatar tiré au hasard parmi les objets débloqués au niveau donné (graine : prénom, ou aléatoire). */
export function randomAvatar(seed: string = String(Math.random()), level = 1): AvatarConfig {
  const r = rng(seed);
  const pick = (id: CategoryId) => {
    const opts = CATEGORIES.find((c) => c.id === id)!.options.filter((o) => !isLocked(o, level) && o.value !== NONE);
    return opts[Math.floor(r() * opts.length)]?.value;
  };
  const cfg = { ...DEFAULT_AVATAR };
  for (const c of CATEGORIES) {
    const v = pick(c.id);
    if (v !== undefined) (cfg as Record<string, unknown>)[c.id] = v;
  }
  // Tirages naturels : barbe, casquette et gestes restent occasionnels.
  if (r() < 0.65) cfg.beard = NONE;
  if (r() < 0.85) cfg.accessory = NONE;
  if (r() < 0.7) cfg.gesture = NONE;
  if (r() < 0.25) cfg.brows = NONE;
  // La plupart des avatars gardent une expression normale.
  if (r() < 0.8) cfg.expression = NONE;
  // Les lunettes sont nombreuses dans le pack : on garde des yeux nus la plupart du temps.
  if (r() < 0.6) cfg.eyes = BARE_EYES[Math.floor(r() * BARE_EYES.length)];
  return cfg;
}

/** Un objet verrouillé (après une baisse de niveau), inconnu (ancien avatar) ou manquant reprend la valeur par défaut. */
export function sanitize(cfg: Partial<AvatarConfig> | undefined, level: number): AvatarConfig {
  const out = { ...DEFAULT_AVATAR };
  for (const c of CATEGORIES) {
    const v = cfg?.[c.id];
    const opt = c.options.find((o) => o.value === v);
    if (opt && !isLocked(opt, level)) (out as Record<string, unknown>)[c.id] = v;
  }
  return out;
}

/** Vrai si l'avatar enregistré vient de l'ancien générateur (il est alors remplacé par un Notionist). */
export const isLegacyAvatar = (cfg: object | undefined) => !!cfg && !('lips' in cfg);

// ————— Dessin —————

/** Couleur d'une pastille de l'éditeur. */
export function swatchColor(cat: CategoryId, value: number): string | undefined {
  return cat === 'bg' ? BG_COLORS[value] : undefined;
}

/** Cadrages sur la toile du pack (1744 x 1561) : buste pour l'avatar rond, visage pour les petites vignettes. */
export const FRAMES = { bust: '200 30 1280 1280', face: '515 290 680 680' } as const;

const LAYERS: [Layer | 'base', CategoryId | null][] = [
  ['base', null],
  ['body', 'body'],
  ['hair', 'hair'],
  ['beard', 'beard'],
  ['lips', 'lips'],
  ['nose', 'nose'],
  ['eyes', 'eyes'],
  ['brows', 'brows'],
  ['accessories', 'accessory'],
  ['gesture', 'gesture'],
];

type Box = [number, number, number, number];
const boxOf = (layer: Layer, id: string) => NOTIONISTS[layer].items.find((i) => i.id === id)?.b;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const r1 = (v: number) => Math.round(v * 1000) / 1000;

/** Boîte de la bouche pour laquelle les barbes du pack ont été dessinées. */
const MOUTH_REF: Box = [884, 720, 1000, 790];
/** Espace laissé entre la bouche et la barbe. */
const GAP = 4;
/** Espace minimal entre le bas du nez et la barbe. */
export const NOSE_GAP = 16;
/** Plus bas que peut descendre le bas de la bouche (le menton du pack est vers y = 850). */
const CHIN_LIMIT = 834;
/** Taille minimale de la moustache quand la place manque entre le nez et la bouche. */
const MIN_MUSTACHE_SCALE = 0.3;

/** Une tranche horizontale de la barbe et la transformation affine (matrix a b c d e f) qui la déforme. */
export interface BeardSlice {
  y1: number;
  y2: number;
  m: [number, number, number, number, number, number];
}

/** Boucs : moustache et menton séparés. */
const GOATEES = new Set(['8', '11']);
const lipsPart = (id: string) => NOTIONISTS.lips.items.find((i) => i.id === id);
/** Inclinaison maximale de la moustache (radians). */
const MAX_TILT = (25 * Math.PI) / 180;

const shiftM = (dx: number, dy: number): BeardSlice['m'] => [1, 0, 0, 1, r1(dx), r1(dy)];

/** Point le plus haut du bord supérieur d'une moustache transformée, au-dessus de la bande [x1, x2] (sinon null). */
export function topOver(m: BeardSlice['m'], B: Box, x1: number, x2: number): number | null {
  const at = (x: number) => [m[0] * x + m[2] * B[1] + m[4], m[1] * x + m[3] * B[1] + m[5]] as const;
  const [ax, ay] = at(B[0]);
  const [bx, by] = at(B[2]);
  const lo = Math.max(Math.min(ax, bx), x1);
  const hi = Math.min(Math.max(ax, bx), x2);
  if (lo > hi) return null;
  const yAt = (x: number) => (bx === ax ? Math.min(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax));
  return Math.min(yAt(lo), yAt(hi));
}

/**
 * Pose une moustache (boîte B, bas à yb) sur le haut de la bouche, inclinée comme elle, à distance du nez
 * (seulement là où elle passe sous le nez). Si la place manque, la bouche descend (sans passer sous le menton),
 * puis la moustache rapetisse un peu, sans changer de forme ni d'inclinaison.
 */
function mustache(B: Box, yb: number, lips: string, M0: Box, nose: Box, rcx: number) {
  const t = lipsPart(lips)?.t ?? [M0[0], M0[1], M0[2], M0[1]];
  const angle = clamp(Math.atan2(t[3] - t[1], t[2] - t[0]), -MAX_TILT, MAX_TILT);
  const mc = (B[0] + B[2]) / 2;
  const lineY = (t[1] + t[3]) / 2;
  const ceiling = nose[3] + NOSE_GAP;
  const cx = rcx + clamp((t[0] + t[2]) / 2 - rcx, -45, 25);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const matrix = (k: number, cy: number): BeardSlice['m'] => [
    r1(k * cos), r1(k * sin), r1(-k * sin), r1(k * cos), r1(cx - k * (cos * mc - sin * yb)), r1(cy - k * (sin * mc + cos * yb)),
  ];
  // Marge pour les pointes et les arrondis du dessin sous le nez.
  const fits = (m: BeardSlice['m']) => {
    const y = topOver(m, B, nose[0] - 6, nose[2] + 6);
    return y === null || y >= ceiling;
  };
  const maxDrop = Math.max(0, CHIN_LIMIT - M0[3]);
  let mouthDy = 0;
  while (mouthDy < maxDrop && !fits(matrix(1, lineY + mouthDy - GAP))) mouthDy = Math.min(maxDrop, mouthDy + 2);
  const cy = lineY + mouthDy - GAP;
  let k = 1;
  while (k > MIN_MUSTACHE_SCALE && !fits(matrix(k, cy))) k = Math.max(MIN_MUSTACHE_SCALE, k - 0.05);
  return { mouthDy, m: matrix(k, cy), cx, cy };
}

/**
 * Adapte la barbe à la bouche choisie pour que rien ne disparaisse :
 * - moustache seule : posée juste au-dessus de la lèvre et inclinée comme elle, sans monter sur le nez ;
 * - menton seul : juste sous la lèvre du bas ;
 * - collier, bouc, barbe pleine : la partie haute reste près de sa place, le menton passe sous la lèvre du bas
 *   et les côtés s'étirent entre les deux.
 * Si la bouche est trop haute pour laisser la place à la moustache, c'est la bouche qui descend un peu.
 */
export function beardFit(beard: string, lips: string, nose: string): { mouthDy: number; slices: BeardSlice[] } {
  const part = NOTIONISTS.beard.items.find((i) => i.id === beard);
  const M0 = boxOf('lips', lips);
  if (!part?.b || !part.h || !M0) return { mouthDy: 0, slices: part ? [{ y1: -1e4, y2: 1e4, m: shiftM(0, 0) }] : [] };
  const B = part.b;
  const [h1, h2] = part.h;
  const noseBox: Box = boxOf('nose', nose) ?? [901, 466, 1017, 680];
  const noseBottom = noseBox[3];
  const rcx = (MOUTH_REF[0] + MOUTH_REF[2]) / 2;
  const mcx = (M0[0] + M0[2]) / 2;
  const hasTop = h1 > B[1];
  const hasChin = h2 < B[3];

  if (hasTop && !hasChin) {
    // Moustache seule : entière, posée sur le haut de la bouche et inclinée comme elle.
    const fit = mustache(B, B[3], lips, M0, noseBox, rcx);
    return { mouthDy: fit.mouthDy, slices: [{ y1: -1e4, y2: 1e4, m: fit.m }] };
  }
  if (!hasTop) {
    // Menton seul.
    return { mouthDy: 0, slices: [{ y1: -1e4, y2: 1e4, m: shiftM(clamp(mcx - rcx, -30, 20), M0[3] + GAP - h2) }] };
  }
  if (GOATEES.has(beard)) {
    // Bouc : la moustache se pose et s'incline comme la bouche, le menton passe dessous.
    const fit = mustache([B[0], B[1], B[2], h1], h1, lips, M0, noseBox, rcx);
    const top = fit.cy;
    const bot = Math.max(M0[3] + fit.mouthDy + GAP, top + 10);
    const d = (bot - top) / (h2 - h1);
    const dx = fit.cx - rcx;
    return {
      mouthDy: fit.mouthDy,
      slices: [
        { y1: -1e4, y2: h1, m: fit.m },
        { y1: h1, y2: h2, m: [1, 0, 0, r1(d), r1(dx), r1(top - d * h1)] },
        { y1: h2, y2: 1e4, m: shiftM(dx, bot - h2) },
      ],
    };
  }
  // Collier, barbe pleine : la partie haute bouge peu (elle tient aux joues).
  const dxFull = clamp(mcx - rcx, -15, 15);
  // La partie haute ne remonte jamais vers le nez : elle descend s'il le faut.
  const topDy = Math.max(clamp(M0[1] - GAP - h1, -10, 8), noseBottom + NOSE_GAP - (part.n ?? B[1]));
  const mouthDy = Math.round(clamp(h1 + topDy + GAP - M0[1], 0, 30));
  const top = h1 + topDy;
  const bot = Math.max(M0[3] + mouthDy + GAP, top + 10);
  const d = (bot - top) / (h2 - h1);
  return {
    mouthDy,
    slices: [
      { y1: -1e4, y2: h1, m: shiftM(dxFull, topDy) },
      { y1: h1, y2: h2, m: [1, 0, 0, r1(d), r1(dxFull), r1(top - d * h1)] },
      { y1: h2, y2: 1e4, m: shiftM(dxFull, bot - h2) },
    ],
  };
}

/** Le dessin de l'avatar (sans fond), du fond vers l'avant, en coordonnées de la toile du pack. */
export function avatarMarkup(input: AvatarConfig): string {
  const ex = withExpression(input);
  const cfg = ex.cfg;
  const fit = cfg.beard !== NONE ? beardFit(cfg.beard, cfg.lips, cfg.nose) : null;
  let out = '';
  for (const [layer, key] of LAYERS) {
    const l = NOTIONISTS[layer];
    const id = key ? String(cfg[key]) : l.items[0].id;
    const part = l.items.find((i) => i.id === id);
    if (!part) {
      if (layer === 'brows') out += ex.extras;
      continue;
    }
    const [x, y] = l.pos;
    if (layer === 'beard' && fit) {
      // La barbe est découpée en tranches horizontales (qui se chevauchent d'un pixel), chacune déformée.
      const g = `<g transform="translate(${x} ${y})">${part.svg}</g>`;
      fit.slices.forEach((sl, i) => {
        const cid = `beard-cut-${i}`;
        out +=
          `<clipPath id="${cid}" clipPathUnits="userSpaceOnUse"><rect x="-10000" y="${sl.y1 - 1.5}" width="30000" height="${sl.y2 - sl.y1 + 3}"/></clipPath>` +
          `<g transform="matrix(${sl.m.join(' ')})"><g clip-path="url(#${cid})">${g}</g></g>`;
      });
      continue;
    }
    if (layer === 'eyes' && ex.custom) {
      out += customEyes(ex.custom);
      continue;
    }
    const dy = layer === 'lips' && fit ? fit.mouthDy : 0;
    // Bouche retournée autour de son centre (moue triste ou fâchée).
    const c = layer === 'lips' && ex.flip ? part.b : undefined;
    const flip = c ? ` rotate(180 ${(c[0] + c[2]) / 2 - x} ${(c[1] + c[3]) / 2 - y})` : '';
    out += `<g transform="translate(${x} ${y + dy})${flip}">${part.svg}</g>`;
    if (layer === 'brows') out += ex.extras;
  }
  return out;
}

/** L'avatar en SVG autonome, rond sur son fond (affichage, partage, export). */
export function avatarSvg(cfg: AvatarConfig, size = 200, frame: keyof typeof FRAMES = 'bust'): string {
  const [x, y, w] = FRAMES[frame].split(' ').map(Number);
  const bg = BG_COLORS[cfg.bg] ?? BG_COLORS[0];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}" viewBox="${FRAMES[frame]}">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${bg}"/>${avatarMarkup(cfg)}</svg>`
  );
}
