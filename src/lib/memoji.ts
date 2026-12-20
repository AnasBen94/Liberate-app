/**
 * Avatar façon « Memoji » : un visage dessiné et personnalisable (peau, coiffure, yeux, bouche,
 * barbe, lunettes, couvre-chef, haut). Dessin original, en volume léger (dégradés doux, reflets).
 *
 * Ce fichier ne dépend de rien : il décrit le dessin comme une liste de formes SVG (toile 100 × 100),
 * que `components/memoji.tsx` affiche avec react-native-svg et que `scripts/memoji/preview.ts`
 * transforme en image pour vérifier le rendu. Le fond reste transparent : c'est la couleur de profil.
 */

export const SKINS = ['#FFDCC2', '#F6C9A4', '#E3A77F', '#C88559', '#9C5F3B', '#6B3F26'] as const;

export const HAIR_COLORS: { color: string; level: number }[] = [
  { color: '#1C1A1A', level: 1 }, // noir
  { color: '#3B2A22', level: 1 }, // brun foncé
  { color: '#6B4630', level: 1 }, // châtain
  { color: '#A0522D', level: 1 }, // auburn
  { color: '#D9A85B', level: 1 }, // blond
  { color: '#ECD9A8', level: 1 }, // blond platine
  { color: '#A9A9AE', level: 1 }, // gris
  { color: '#C8452D', level: 1 }, // roux
  { color: '#F28DB2', level: 3 }, // rose
  { color: '#4E8FE8', level: 5 }, // bleu
  { color: '#8E5BE8', level: 7 }, // violet
];

export const EYE_COLORS = ['#5A3A22', '#2A1D15', '#8A6A2F', '#4F8A4B', '#3F7FC4', '#7D8A96'] as const;

export const TOP_COLORS = ['#7C39D6', '#1E1F22', '#FFFFFF', '#3D7BFF', '#FF5A3C', '#1F9D57', '#F7B733', '#E83F8A', '#8A8F98', '#F1E3CC'] as const;

export const HAIRS = ['short', 'buzz', 'quiff', 'curly', 'afro', 'long', 'bob', 'bun', 'braids', 'bald'] as const;
export const EYES = ['open', 'lashes', 'happy', 'wink', 'sleepy'] as const;
export const BROWS = ['soft', 'straight', 'raised', 'thick'] as const;
export const MOUTHS = ['smile', 'grin', 'laugh', 'smirk', 'calm', 'o'] as const;
export const BEARDS = ['none', 'stubble', 'mustache', 'goatee', 'full'] as const;
export const GLASSES = ['none', 'round', 'square', 'sun'] as const;
export const HEADWEAR = ['none', 'cap', 'beanie', 'hijab'] as const;

export type Hair = (typeof HAIRS)[number];
export type Eyes = (typeof EYES)[number];
export type Brows = (typeof BROWS)[number];
export type Mouth = (typeof MOUTHS)[number];
export type Beard = (typeof BEARDS)[number];
export type Glasses = (typeof GLASSES)[number];
export type Headwear = (typeof HEADWEAR)[number];

export interface Memoji {
  skin: number;
  hair: Hair;
  hairColor: number;
  eyes: Eyes;
  eyeColor: number;
  brows: Brows;
  mouth: Mouth;
  beard: Beard;
  glasses: Glasses;
  headwear: Headwear;
  /** Couleur du haut, et du voile ou du bonnet. */
  top: number;
  freckles: boolean;
}

/** Ce qui s'affiche à la place de la photo : l'avatar, la photo, ou l'initiale sur la couleur de profil. */
export type PicMode = 'avatar' | 'photo' | 'initial';
export const PIC_MODES: PicMode[] = ['avatar', 'photo', 'initial'];

export const DEFAULT_MEMOJI: Memoji = {
  skin: 1,
  hair: 'short',
  hairColor: 1,
  eyes: 'open',
  eyeColor: 0,
  brows: 'soft',
  mouth: 'smile',
  beard: 'none',
  glasses: 'none',
  headwear: 'none',
  top: 0,
  freckles: false,
};

// ——— Choix au hasard et lecture sûre (données venues du serveur ou d'une ancienne version) ———

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h >>> 0;
}

/** Un avatar au hasard, toujours avec des options de départ (rien de verrouillé). */
export function randomMemoji(seed = Math.floor(Math.random() * 2 ** 31)): Memoji {
  const r = rng(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const starterHair = HAIR_COLORS.map((c, i) => (c.level <= 1 && i !== 6 ? i : -1)).filter((i) => i >= 0);
  return {
    skin: Math.floor(r() * SKINS.length),
    hair: pick(HAIRS.filter((h) => h !== 'bald')),
    hairColor: pick(starterHair),
    eyes: r() < 0.7 ? 'open' : pick(EYES),
    eyeColor: Math.floor(r() * EYE_COLORS.length),
    brows: pick(BROWS),
    mouth: r() < 0.6 ? pick(['smile', 'grin'] as const) : pick(MOUTHS),
    beard: r() < 0.75 ? 'none' : pick(BEARDS),
    glasses: r() < 0.75 ? 'none' : pick(GLASSES.filter((g) => g !== 'sun')),
    headwear: 'none',
    top: Math.floor(r() * TOP_COLORS.length),
    freckles: r() < 0.15,
  };
}

const oneOf = <T extends string>(xs: readonly T[], v: unknown, d: T): T => (xs.includes(v as T) ? (v as T) : d);
const index = (n: number, v: unknown, d: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : d);

/** Lit un avatar enregistré ; complète ce qui manque. `null` si ce n'est pas un avatar. */
export function normalizeMemoji(x: unknown): Memoji | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const d = DEFAULT_MEMOJI;
  return {
    skin: index(SKINS.length, o.skin, d.skin),
    hair: oneOf(HAIRS, o.hair, d.hair),
    hairColor: index(HAIR_COLORS.length, o.hairColor, d.hairColor),
    eyes: oneOf(EYES, o.eyes, d.eyes),
    eyeColor: index(EYE_COLORS.length, o.eyeColor, d.eyeColor),
    brows: oneOf(BROWS, o.brows, d.brows),
    mouth: oneOf(MOUTHS, o.mouth, d.mouth),
    beard: oneOf(BEARDS, o.beard, d.beard),
    glasses: oneOf(GLASSES, o.glasses, d.glasses),
    headwear: oneOf(HEADWEAR, o.headwear, d.headwear),
    top: index(TOP_COLORS.length, o.top, d.top),
    freckles: o.freckles === true,
  };
}

/** Ce qui est enregistré dans `profiles.avatar` : le mode d'affichage et l'avatar. */
export interface StoredLook {
  v: 2;
  mode: PicMode;
  memoji: Memoji | null;
}

export function storedLook(mode: PicMode, memoji: Memoji | null | undefined): StoredLook {
  return { v: 2, mode, memoji: memoji ?? null };
}

/** Lit `profiles.avatar`. Les anciens avatars (v1) et tout le reste sont ignorés. */
export function readLook(x: unknown): { mode: PicMode | null; memoji: Memoji | null } {
  if (!x || typeof x !== 'object') return { mode: null, memoji: null };
  const o = x as Record<string, unknown>;
  if (o.v !== 2) return { mode: null, memoji: null };
  return { mode: PIC_MODES.includes(o.mode as PicMode) ? (o.mode as PicMode) : null, memoji: normalizeMemoji(o.memoji) };
}

/** Les champs d'un ami lus depuis `profiles.avatar`. */
export function lookOf(x: unknown): { picMode: PicMode | null; memoji: Memoji | null } {
  const l = readLook(x);
  return { picMode: l.mode, memoji: l.memoji };
}

/**
 * Ce qu'on affiche vraiment. Sans choix enregistré : la photo s'il y en a une, sinon l'initiale.
 * Un mode sans contenu (avatar absent, photo absente) retombe sur l'initiale.
 */
export function effectiveMode(mode: PicMode | null | undefined, has: { photo: boolean; memoji: boolean }): PicMode {
  const m = mode ?? (has.photo ? 'photo' : 'initial');
  if (m === 'avatar' && !has.memoji) return 'initial';
  if (m === 'photo' && !has.photo) return 'initial';
  return m;
}

export const hairColorUnlocked = (i: number, level: number) => (HAIR_COLORS[i]?.level ?? 99) <= level;

// ——— Dessin ———
// Style « volume » : formes pleines, dégradés doux, ombres et reflets faits de dégradés transparents
// (pas de filtre, pour un rendu identique sur iPhone, Android et web).

export type Shape =
  | { k: 'path'; d: string; fill: string; op?: number; fop?: number; stroke?: string; sw?: number; tf?: string }
  | { k: 'circle'; cx: number; cy: number; r: number; fill: string; op?: number; fop?: number; stroke?: string; sw?: number; tf?: string }
  | { k: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; op?: number; fop?: number; stroke?: string; sw?: number; tf?: string };

export type Stop = [offset: number, color: string, opacity?: number];
export type Gradient =
  | { id: string; type: 'radial'; cx: number; cy: number; r: number; fx?: number; fy?: number; stops: Stop[] }
  | { id: string; type: 'linear'; x1: number; y1: number; x2: number; y2: number; stops: Stop[] };

export interface Art {
  defs: Gradient[];
  shapes: Shape[];
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
/** Éclaircit (amt > 0) ou assombrit (amt < 0) une couleur. */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const t = amt > 0 ? 255 : 0;
  const p = Math.abs(amt);
  return `#${toHex(r + (t - r) * p)}${toHex(g + (t - g) * p)}${toHex(b + (t - b) * p)}`;
}
/** Mélange deux couleurs (t = 0 : a, t = 1 : b). */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return `#${toHex(x[0] + (y[0] - x[0]) * t)}${toHex(x[1] + (y[1] - x[1]) * t)}${toHex(x[2] + (y[2] - x[2]) * t)}`;
}

/** Symétrie gauche-droite d'un tracé absolu (M, L, C, Q, Z). */
export function mirror(d: string): string {
  return d.replace(/([MLCQ])([^MLCQZ]*)/g, (_, cmd: string, args: string) => {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    return cmd + n.map((v, i) => (i % 2 === 0 ? +(100 - v).toFixed(2) : v)).join(' ') + ' ';
  });
}

const HEAD = 'M50 15 C67 15 77.5 27 77.5 43 C77.5 52 75.5 60 70.5 66.5 C65.5 72.5 58 76.5 50 76.5 C42 76.5 34.5 72.5 29.5 66.5 C24.5 60 22.5 52 22.5 43 C22.5 27 33 15 50 15 Z';
const EAR = 'M25 40.5 C20.2 38.8 17.8 43.6 18.4 48.6 C19 54 22.2 57 26 55.8 Z';
const EAR_IN = 'M24.4 43.6 C21.8 43.4 21 47.4 21.6 50.2 C22.2 52.8 23.6 53.6 24.8 53';
const LONG_STRAND = 'M23.5 40 C19.5 52 19 66 21.5 78 C23 84 26 88 29.5 90.5 C27.5 82 27 72 28 62 C28.6 54 29.5 47 30.5 41 Z';
const BOB_SIDE = 'M22.6 38 C20.2 48 20 58 21.4 67.5 L27.5 68.5 C26.5 60 26.4 50 27.5 40 Z';
const EYE_L = 39.5;
const EYE_R = 60.5;
const EYE_Y = 46;

/** Le dessin complet d'un avatar, prêt à afficher. `uid` rend les dégradés uniques sur une même page. */
export function memojiArt(m: Memoji, uid = `mj${hashString(JSON.stringify(m)).toString(36)}`): Art {
  const skin = SKINS[m.skin] ?? SKINS[1];
  const hair = HAIR_COLORS[m.hairColor]?.color ?? HAIR_COLORS[1].color;
  const top = TOP_COLORS[m.top] ?? TOP_COLORS[0];
  const iris = EYE_COLORS[m.eyeColor] ?? EYE_COLORS[0];
  const lash = '#1D1517';
  const lip = mix(skin, '#C4475A', 0.4);
  const lipDark = shade(lip, -0.28);
  const id = (s: string) => `${uid}-${s}`;
  const url = (s: string) => `url(#${id(s)})`;
  const hijab = m.headwear === 'hijab';

  const defs: Gradient[] = [
    { id: id('skin'), type: 'radial', cx: 0.46, cy: 0.4, r: 0.62, stops: [[0, shade(skin, 0.16)], [0.6, skin], [1, shade(skin, -0.17)]] },
    { id: id('ear'), type: 'radial', cx: 0.6, cy: 0.45, r: 0.7, stops: [[0, skin], [1, shade(skin, -0.2)]] },
    { id: id('neck'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, shade(skin, -0.28)], [0.55, shade(skin, -0.1)], [1, shade(skin, -0.04)]] },
    { id: id('nose'), type: 'radial', cx: 0.45, cy: 0.35, r: 0.65, stops: [[0, shade(skin, 0.2)], [0.7, skin], [1, shade(skin, -0.08)]] },
    { id: id('hair'), type: 'linear', x1: 0.15, y1: 0, x2: 0.75, y2: 1, stops: [[0, shade(hair, 0.3)], [0.45, hair], [1, shade(hair, -0.32)]] },
    { id: id('curl'), type: 'radial', cx: 0.38, cy: 0.32, r: 0.7, stops: [[0, shade(hair, 0.38)], [0.55, hair], [1, shade(hair, -0.38)]] },
    { id: id('brow'), type: 'linear', x1: 0, y1: 0, x2: 1, y2: 0, stops: [[0, shade(hair, -0.2)], [1, shade(hair, -0.05)]] },
    { id: id('top'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, shade(top, 0.14)], [1, shade(top, -0.18)]] },
    { id: id('cloth'), type: 'radial', cx: 0.42, cy: 0.3, r: 0.8, stops: [[0, shade(top, 0.22)], [0.55, top], [1, shade(top, -0.25)]] },
    { id: id('knit'), type: 'radial', cx: 0.38, cy: 0.32, r: 0.7, stops: [[0, shade(top, 0.3)], [0.6, top], [1, shade(top, -0.3)]] },
    { id: id('sclera'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, '#C9CED8'], [0.38, '#FFFFFF'], [1, '#F1F2F6']] },
    { id: id('iris'), type: 'radial', cx: 0.5, cy: 0.66, r: 0.62, stops: [[0, shade(iris, 0.5)], [0.55, iris], [1, shade(iris, -0.5)]] },
    { id: id('lip'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, shade(lip, -0.06)], [0.6, shade(lip, 0.1)], [1, shade(lip, -0.12)]] },
    { id: id('teeth'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, '#FFFFFF'], [1, '#E4E2E8']] },
    { id: id('sun'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, '#2C2B33', 0.95], [1, '#6E6C7A', 0.82]] },
  ];

  let glows = 0;
  /** Ombre ou lumière douce : une ellipse qui s'efface vers ses bords. */
  const glow = (cx: number, cy: number, rx: number, ry: number, color: string, alpha: number, tf?: string): Shape => {
    const gid = id(`g${glows++}`);
    defs.push({ id: gid, type: 'radial', cx: 0.5, cy: 0.5, r: 0.5, stops: [[0, color, alpha], [1, color, 0]] });
    return { k: 'ellipse', cx, cy, rx, ry, fill: `url(#${gid})`, tf };
  };
  const P = (d: string, fill: string, op?: number, tf?: string): Shape => ({ k: 'path', d, fill, op, tf });
  const S = (d: string, stroke: string, sw: number, op?: number, tf?: string): Shape => ({ k: 'path', d, fill: 'none', stroke, sw, op, tf });
  const C = (cx: number, cy: number, r: number, fill: string, op?: number): Shape => ({ k: 'circle', cx, cy, r, fill, op });
  const E = (cx: number, cy: number, rx: number, ry: number, fill: string, op?: number, tf?: string): Shape => ({ k: 'ellipse', cx, cy, rx, ry, fill, op, tf });
  const both = (d: string) => [d, mirror(d)];
  const groove = (d: string, op = 0.5) => S(d, shade(hair, -0.5), 1, op);
  const shine = (d: string, op = 0.45) => S(d, shade(hair, 0.55), 1.3, op);
  const curl = (x: number, y: number, r: number): Shape => ({ k: 'circle', cx: x, cy: y, r, fill: url('curl') });
  const arc = (cx: number, cy: number, rad: number, from: number, to: number, n: number, r: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((from + ((to - from) * i) / Math.max(1, n - 1)) * Math.PI) / 180;
      return curl(+(cx + Math.cos(a) * rad).toFixed(2), +(cy + Math.sin(a) * rad).toFixed(2), r);
    });

  const back: Shape[] = [];
  const front: Shape[] = [];
  let fringe = true;
  const capOn = m.headwear === 'cap' || m.headwear === 'beanie';
  const longish = m.hair === 'long' || m.hair === 'bob' || m.hair === 'braids';

  // ——— Cheveux ———
  switch (m.hair) {
    case 'bald':
      fringe = false;
      break;
    case 'buzz':
      front.push(P('M24.5 42 C23.5 25 35 14.5 50 14.5 C65 14.5 76.5 25 75.5 42 C73.5 33 68 28.6 61 27.4 C55 28.8 45 28.8 39 27.4 C32 28.6 26.5 33 24.5 42 Z', url('hair'), 0.92));
      front.push(shine('M36 19 C42 16.4 50 15.8 58 17', 0.3));
      break;
    case 'short':
      front.push(P('M22 46 C19.5 30 24 17 35 11.5 C44 7 58 7 67 12 C76.5 17.5 80.5 30 78 46 C76.8 39 75 34 72 30.5 C68 31.5 63 31 59 28.5 C54 31 46 31.5 40 29.2 C35 31.8 30 33 27.2 33.4 C24.8 37 23 41 22 46 Z', url('hair')));
      front.push(groove('M28 26 C34 18 44 13.5 56 13.5'), groove('M36 27.5 C42 20 52 17 63 18.5'), groove('M47 28.6 C53 22.5 62 21 70 24.5'), groove('M60 12.5 C67 14.5 73 19 76 26'));
      front.push(shine('M33 17.5 C39 12.5 47 10.8 55 11.2'));
      break;
    case 'quiff':
      front.push(P('M22 46 C19.5 31 23 19 31 13.5 C37 6 50 2.5 62 5 C72 7.5 79 15 79 26 C79.5 33 79 40 78 46 C76.8 39 75 34 72 30.5 C67 31 61 29.5 57 26.5 C52 28.8 44 30 38 29.6 C33 31.5 29 33 27.2 33.6 C24.8 37 23 41 22 46 Z', url('hair')));
      front.push(groove('M34 24 C38 13 50 7.5 63 8.5'), groove('M44 26 C48 17 58 12.5 70 14.5'), groove('M55 26.4 C60 20 68 18 75 21'), groove('M27 34 C27 26 30 20 34 16'));
      front.push(shine('M36 15 C42 8.5 52 6 60 6.8'));
      break;
    case 'curly':
      front.push(P('M23 46 C21 28 32 13 50 13 C68 13 79 28 77 46 C75 38 70 32 63 30 C56 32 44 32 37 30 C30 32 25 38 23 46 Z', url('hair')));
      front.push(...arc(50, 35, 26, 165, 375, 14, 6.6), ...arc(50, 37, 18.5, 205, 335, 7, 5.4));
      front.push(curl(22.4, 44, 5.2), curl(21.6, 51, 4.6), curl(77.6, 44, 5.2), curl(78.4, 51, 4.6));
      break;
    case 'afro':
      back.push(E(50, 33, 36, 31, url('hair')), ...arc(50, 34, 31, 140, 400, 18, 8.4));
      front.push(P('M24 44 C23 26 35 16 50 16 C65 16 77 26 76 44 C73.5 34 64 28 50 28 C36 28 26.5 34 24 44 Z', url('hair')));
      front.push(...arc(50, 38, 19.5, 210, 330, 7, 5));
      break;
    case 'long':
      back.push(P('M19 48 C16 24 30 8.5 50 8.5 C70 8.5 84 24 81 48 C80.5 62 83 74 86 88 C80 92 72 92 66 87 L34 87 C28 92 20 92 14 88 C17 74 19.5 62 19 48 Z', url('hair')));
      back.push(glow(50, 80, 16, 9, '#000000', 0.45));
      front.push(P('M23 50 C20 30 27 14 40 10 C53 6 68 9 75 18 C80 25 80.5 36 78.5 48 C77 40 75 34 71.5 30 C62 33 50 31 42.5 24.5 C38 32 31 37 26.5 40.5 C24.5 43.5 23.6 46.5 23 50 Z', url('hair')));
      for (const d of both(LONG_STRAND)) front.push(P(d, url('hair')));
      front.push(groove('M42 12 C52 10 64 12 72 19'), groove('M40 24 C47 19 58 17 70 21'), groove('M30 30 C34 22 38 16 44 12.5'));
      for (const d of both('M24.6 50 C23.4 60 23.6 72 26.4 84')) front.push(groove(d, 0.4));
      front.push(shine('M45 11 C53 9.4 61 10.2 67 13'), shine('M22.4 56 C22 64 22.6 70 24 76', 0.3));
      break;
    case 'bob':
      back.push(P('M19.5 46 C18 22 32 9 50 9 C68 9 82 22 80.5 46 L81.5 66 C79 71 73 72 69 69 L31 69 C27 72 21 71 18.5 66 Z', url('hair')));
      front.push(P('M22.5 50 C20 28 31 11 50 11 C69 11 80 28 77.5 50 C76.6 43 75.8 37.5 74.5 34 C66 36.4 34 36.4 25.5 34 C24.2 37.5 23.4 43 22.5 50 Z', url('hair')));
      for (const d of both(BOB_SIDE)) front.push(P(d, url('hair')));
      for (const d of ['M34 34.6 L33 22', 'M42 35.3 L41.6 18', 'M50 35.5 L50.6 16.5', 'M58 35.3 L59 18', 'M66 34.6 L67.5 22']) front.push(groove(d, 0.4));
      front.push(shine('M33 17 C40 13 50 12 58 13'));
      break;
    case 'bun':
      back.push({ k: 'circle', cx: 50, cy: 8.5, r: 9.5, fill: url('curl') });
      back.push(S('M44 8.5 C44 3.5 53 2.5 55.5 7 C57.5 11 53 13.5 49.5 12', shade(hair, -0.45), 1, 0.5));
      front.push(P('M23.5 44 C22 26 34 13 50 13 C66 13 78 26 76.5 44 C74.5 34 68 27 59 25.5 C54 27 46 27 41 25.5 C32 27 25.5 34 23.5 44 Z', url('hair')));
      front.push(groove('M30 34 C34 24 42 18 50 16.5'), groove('M70 34 C66 24 58 18 50 16.5'), groove('M41 26 C44 21 47 18 50 16.6'), groove('M59 26 C56 21 53 18 50 16.6'));
      front.push(shine('M36 22 C40 17.5 45 15.4 49 15'));
      break;
    case 'braids': {
      front.push(P('M23 46 C21 27 33 13 50 13 C67 13 79 27 77 46 C75 37 69 30.5 61 28.5 C57 30 53 30 50 28 C47 30 43 30 39 28.5 C31 30.5 25 37 23 46 Z', url('hair')));
      front.push(S('M50 28 L50 13.6', shade(hair, -0.55), 1.1, 0.7));
      front.push(groove('M48 15 C40 17 32 24 27 36'), groove('M52 15 C60 17 68 24 73 36'), groove('M47 20 C41 23 35 29 31 37'), groove('M53 20 C59 23 65 29 69 37'));
      for (const x of [21, 79]) {
        for (let i = 0; i < 9; i++) {
          const y = 45 + i * 5.4;
          const off = (i % 2 === 0 ? -0.7 : 0.7) * (x < 50 ? 1 : -1);
          front.push({ k: 'ellipse', cx: x + off, cy: y, rx: 4.3 - i * 0.12, ry: 3.4, fill: url('curl') });
        }
      }
      front.push(shine('M36 19 C41 16 46 14.6 49 14.4'));
      break;
    }
  }

  // ——— Derrière la tête ———
  if (hijab) {
    back.length = 0;
    back.push(P('M16 52 C13 22 30 6.5 50 6.5 C70 6.5 87 22 84 52 C83 68 80 80 74 88 L26 88 C20 80 17 68 16 52 Z', url('cloth')));
  } else if (capOn && !longish) {
    back.length = 0;
  }
  const out: Shape[] = [...back];

  // ——— Haut, cou, oreilles ———
  out.push(P('M8 101 C8 89 20 82 34 80.5 C38 84.5 62 84.5 66 80.5 C80 82 92 89 92 101 Z', url('top')));
  out.push(glow(22, 92, 12, 9, '#FFFFFF', 0.18), glow(78, 92, 12, 9, '#000000', 0.12));
  if (!hijab) {
    out.push(S('M35.8 80.8 C40.5 86.2 59.5 86.2 64.2 80.8', shade(top, -0.18), 2.4));
    out.push(P('M41.5 63 L41.5 80 C44 85 56 85 58.5 80 L58.5 63 Z', url('neck')));
    out.push(glow(50, 72, 11, 6, shade(skin, -0.6), 0.45));
    for (const d of both(EAR)) out.push(P(d, url('ear')));
    for (const d of both(EAR_IN)) out.push(S(d, shade(skin, -0.3), 1.1, 0.55));
  }

  // ——— Visage ———
  out.push(P(HEAD, url('skin')));
  out.push(glow(25, 52, 6, 14, shade(skin, -0.5), 0.22), glow(75, 52, 6, 14, shade(skin, -0.5), 0.22));
  out.push(glow(50, 72, 12, 4.5, shade(skin, -0.45), 0.22));
  out.push(glow(46, 27, 13, 7, '#FFFFFF', 0.22));
  if (!hijab && fringe && !capOn) out.push(glow(50, 30, 24, 6.5, shade(skin, -0.55), 0.3));
  if (hijab) out.push(glow(50, 23, 22, 7, shade(skin, -0.55), 0.35), glow(24.5, 46, 5, 13, shade(skin, -0.6), 0.32), glow(75.5, 46, 5, 13, shade(skin, -0.6), 0.32));
  out.push(glow(EYE_L, 40.5, 8, 4, shade(skin, -0.45), 0.14), glow(EYE_R, 40.5, 8, 4, shade(skin, -0.45), 0.14));
  out.push(glow(33.5, 58, 7, 4.6, '#FF6F7E', 0.32), glow(66.5, 58, 7, 4.6, '#FF6F7E', 0.32));
  out.push(glow(35, 55, 5, 3, '#FFFFFF', 0.16), glow(65, 55, 5, 3, '#FFFFFF', 0.16));
  if (m.freckles) {
    const f = shade(skin, -0.32);
    for (const [x, y] of [[31.5, 54], [34.5, 55.6], [33, 57.6], [36.8, 53.6], [37.6, 56.6], [44.6, 51.4], [55.4, 51.4]] as const) {
      out.push(C(x, y, 0.62, f, 0.6), C(100 - x, y, 0.62, f, 0.6));
    }
  }

  // ——— Barbe ———
  if (m.beard === 'stubble') {
    out.push(P('M25.5 50 C26.5 64 35 75.5 50 76.4 C65 75.5 73.5 64 74.5 50 C72 58 67.5 62 61 63.2 C57 67 43 67 39 63.2 C32.5 62 28 58 25.5 50 Z', hair, 0.2));
    out.push(P('M41 61.6 C44 59 47.4 59.2 50 60.2 C52.6 59.2 56 59 59 61.6 C55 60.8 45 60.8 41 61.6 Z', hair, 0.25));
  } else if (m.beard === 'full') {
    out.push(P('M23.2 46 C23 62 32 76.5 50 78.5 C68 76.5 77 62 76.8 46 C74.8 55 70 60.5 63 62 C59 67.5 41 67.5 37 62 C30 60.5 25.2 55 23.2 46 Z', url('hair')));
    for (const d of both('M27 54 C29 63 33 69 40 73.5')) out.push(groove(d, 0.45));
    out.push(groove('M45 70 C47 75 53 75 55 70', 0.45), shine('M31 63 C34 68 38 71.5 42 73.4', 0.3));
  } else if (m.beard === 'goatee') {
    out.push(P('M44 67.6 C45 75.4 55 75.4 56 67.6 C53.5 70 46.5 70 44 67.6 Z', url('hair')));
  }

  // ——— Nez ———
  out.push(glow(50, 58.4, 5.6, 2.4, shade(skin, -0.55), 0.35));
  out.push(E(50, 55.2, 4.4, 3.7, url('nose')));
  out.push(E(47.7, 57.4, 0.95, 0.6, shade(skin, -0.5), 0.5), E(52.3, 57.4, 0.95, 0.6, shade(skin, -0.5), 0.5));
  out.push(E(49, 53.6, 1.4, 1.1, '#FFFFFF', 0.45));

  // ——— Bouche ———
  const lips = (tf?: string, thin = false) => {
    if (thin) {
      out.push(P('M43 63 C46 62 48 62.2 50 62.8 C52 62.2 54 62 57 63 C54 63.7 46 63.7 43 63 Z', lipDark, undefined, tf));
      out.push(P('M43.6 63.2 C47 64.1 53 64.1 56.4 63.2 C55 66 52.6 66.7 50 66.7 C47.4 66.7 45 66 43.6 63.2 Z', url('lip'), undefined, tf));
      out.push(E(50, 65, 2.6, 0.7, '#FFFFFF', 0.3, tf));
      return;
    }
    out.push(P('M41.4 61.8 C44.5 60.4 47.5 60.6 50 61.8 C52.5 60.6 55.5 60.4 58.6 61.8 C55 63.6 45 63.6 41.4 61.8 Z', lipDark, undefined, tf));
    out.push(P('M42.2 62.6 C46 64.3 54 64.3 57.8 62.6 C56.2 66.8 53.2 67.9 50 67.9 C46.8 67.9 43.8 66.8 42.2 62.6 Z', url('lip'), undefined, tf));
    out.push(S('M40.8 61.4 C45 63.8 55 63.8 59.2 61.4', shade(lipDark, -0.35), 0.9, undefined, tf));
    out.push(E(50, 65.4, 3.2, 0.9, '#FFFFFF', 0.35, tf));
  };
  const open = (bottom: number, wide: number) => {
    const l = 50 - wide;
    const r = 50 + wide;
    out.push(P(`M${l} 61.4 C${l + 4} 62.6 ${r - 4} 62.6 ${r} 61.4 C${r - 1} ${bottom - 2.6} ${r - 4.5} ${bottom} 50 ${bottom} C${l + 4.5} ${bottom} ${l + 1} ${bottom - 2.6} ${l} 61.4 Z`, '#4A1820'));
    out.push(glow(50, bottom - 2, wide * 0.55, 2.2, '#E7707C', 0.95));
    out.push(P(`M${l + 1.4} 62.1 C${l + 5} 63.3 ${r - 5} 63.3 ${r - 1.4} 62.1 L${r - 2} 64.9 C${r - 6} 65.9 ${l + 6} 65.9 ${l + 2} 64.9 Z`, url('teeth')));
    out.push(P(`M${l - 0.6} 61.2 C${l + 3} 59.3 47.6 59.6 50 60.7 C52.4 59.6 ${r - 3} 59.3 ${r + 0.6} 61.2 C${r - 4} 62.3 ${l + 4} 62.3 ${l - 0.6} 61.2 Z`, lipDark));
    out.push(S(`M${l + 1} ${bottom - 5.4} C${l + 3.6} ${bottom - 0.8} 46.4 ${bottom + 0.7} 50 ${bottom + 0.7} C53.6 ${bottom + 0.7} ${r - 3.6} ${bottom - 0.8} ${r - 1} ${bottom - 5.4}`, lip, 1.7));
  };
  switch (m.mouth) {
    case 'smile':
      lips();
      break;
    case 'grin':
      open(70.5, 9);
      break;
    case 'laugh':
      open(73.5, 10.5);
      break;
    case 'smirk':
      lips('rotate(-7 50 63)');
      break;
    case 'calm':
      lips(undefined, true);
      break;
    case 'o':
      out.push(E(50, 64.6, 3.6, 4.1, url('lip')), E(50, 64.8, 2.1, 2.6, '#4A1820'));
      break;
  }

  // ——— Moustache ———
  if (m.beard === 'mustache' || m.beard === 'goatee' || m.beard === 'full') {
    out.push(P('M40.6 61.8 C42.8 57.4 47 57.2 50 59.2 C53 57.2 57.2 57.4 59.4 61.8 C56.6 60.6 53.4 60.6 50 61.2 C46.6 60.6 43.4 60.6 40.6 61.8 Z', url('hair')));
    out.push(groove('M44 59.6 L43.4 61', 0.4), groove('M56 59.6 L56.6 61', 0.4));
  }

  // ——— Yeux ———
  const eye = (x: number, lashes: boolean) => {
    const s = x < 50 ? -1 : 1;
    out.push(E(x, EYE_Y, 6.3, 6.7, url('sclera')));
    out.push(C(x, EYE_Y + 0.7, 4.7, url('iris')));
    out.push(C(x, EYE_Y + 0.9, 2.2, '#0E0D12'));
    out.push(glow(x, EYE_Y - 4.2, 6.6, 3.2, '#2A2030', 0.32));
    out.push(C(x + 1.8, EYE_Y - 1.4, 1.55, '#FFFFFF'), C(x - 1.5, EYE_Y + 2.6, 0.6, '#FFFFFF', 0.75));
    out.push(S(`M${x - s * 6.4} ${EYE_Y + 0.4} C${x - s * 5} ${EYE_Y - 6.2} ${x + s * 5} ${EYE_Y - 6.4} ${x + s * 6.8} ${EYE_Y - 0.6}`, lash, lashes ? 2.3 : 1.7));
    out.push(S(`M${x + s * 6.4} ${EYE_Y - 1.2} L${x + s * (lashes ? 8.8 : 7.6)} ${EYE_Y - (lashes ? 3.4 : 2.2)}`, lash, lashes ? 1.6 : 1.2));
    out.push(S(`M${x - 5.4} ${EYE_Y - 6.2} C${x - 3} ${EYE_Y - 8.6} ${x + 3} ${EYE_Y - 8.6} ${x + 5.6} ${EYE_Y - 6.4}`, shade(skin, -0.3), 0.9, 0.45));
    out.push(S(`M${x - 4.4} ${EYE_Y + 5.8} Q${x} ${EYE_Y + 7.4} ${x + 4.4} ${EYE_Y + 5.8}`, shade(skin, -0.2), 0.8, 0.45));
  };
  const closed = (x: number) => {
    out.push(S(`M${x - 5.6} ${EYE_Y + 1.4} Q${x} ${EYE_Y - 4.6} ${x + 5.6} ${EYE_Y + 1.4}`, lash, 2.1));
    const s = x < 50 ? -1 : 1;
    out.push(S(`M${x + s * 5.2} ${EYE_Y + 0.4} L${x + s * 7} ${EYE_Y - 0.8}`, lash, 1.2));
  };
  const sleepy = (x: number) => {
    eye(x, false);
    out.push(P(`M${x - 6.9} ${EYE_Y + 0.4} C${x - 6.3} ${EYE_Y - 8.8} ${x + 6.3} ${EYE_Y - 8.8} ${x + 6.9} ${EYE_Y + 0.4} C${x + 3} ${EYE_Y - 0.6} ${x - 3} ${EYE_Y - 0.6} ${x - 6.9} ${EYE_Y + 0.4} Z`, shade(skin, -0.04)));
    out.push(S(`M${x - 6.6} ${EYE_Y + 0.2} C${x - 3} ${EYE_Y - 0.9} ${x + 3} ${EYE_Y - 0.9} ${x + 6.6} ${EYE_Y + 0.2}`, lash, 1.6));
  };
  if (m.eyes === 'happy') {
    closed(EYE_L);
    closed(EYE_R);
  } else if (m.eyes === 'wink') {
    eye(EYE_L, false);
    closed(EYE_R);
  } else if (m.eyes === 'sleepy') {
    sleepy(EYE_L);
    sleepy(EYE_R);
  } else {
    eye(EYE_L, m.eyes === 'lashes');
    eye(EYE_R, m.eyes === 'lashes');
  }

  // ——— Sourcils ———
  const browFill = m.hair === 'bald' && m.beard === 'none' ? shade(skin, -0.5) : url('brow');
  const [yi, yp, yo, ti] =
    m.brows === 'straight' ? [36.4, 35, 36, 2.4] : m.brows === 'raised' ? [35.8, 31.4, 34.6, 2.2] : m.brows === 'thick' ? [36.8, 33.2, 36, 3.8] : [36.8, 33.4, 35.8, 2.6];
  for (const x of [EYE_L, EYE_R]) {
    const s = x < 50 ? -1 : 1;
    const xi = x - s * 5.4;
    const xo = x + s * 6.8;
    const d = `M${xi} ${yi - ti / 2} Q${x} ${yp - 1} ${xo} ${yo} Q${x} ${yp + ti * 0.65} ${xi} ${yi + ti / 2} Z`;
    out.push(P(d, browFill));
  }

  // ——— Cheveux devant ———
  if (!hijab) {
    if (capOn) {
      // Sous un bonnet ou une casquette : seules les longueurs dépassent.
      if (m.hair === 'long') for (const d of both(LONG_STRAND)) out.push(P(d, url('hair')));
      if (m.hair === 'bob') for (const d of both(BOB_SIDE)) out.push(P(d, url('hair')));
      if (m.hair === 'braids') out.push(...front.filter((s) => s.k === 'ellipse'));
      if (m.hair === 'curly' || m.hair === 'afro') out.push(curl(22.6, 42, 5), curl(77.4, 42, 5), curl(21.8, 49, 4.4), curl(78.2, 49, 4.4));
    } else {
      out.push(...front);
    }
  }

  // ——— Lunettes ———
  if (m.glasses !== 'none') {
    const frame = '#29262E';
    for (const x of [EYE_L, EYE_R]) {
      const lens = m.glasses === 'sun' ? url('sun') : '#FFFFFF';
      const fop = m.glasses === 'sun' ? undefined : 0.14;
      if (m.glasses === 'square') {
        out.push({ k: 'path', d: `M${x - 8.6} ${EYE_Y - 6} L${x + 8.6} ${EYE_Y - 6} C${x + 10} ${EYE_Y - 6} ${x + 10} ${EYE_Y - 5} ${x + 10} ${EYE_Y - 3.6} L${x + 9.6} ${EYE_Y + 3.8} C${x + 9.4} ${EYE_Y + 6.6} ${x + 7.4} ${EYE_Y + 7.4} ${x + 5} ${EYE_Y + 7.4} L${x - 5} ${EYE_Y + 7.4} C${x - 7.4} ${EYE_Y + 7.4} ${x - 9.4} ${EYE_Y + 6.6} ${x - 9.6} ${EYE_Y + 3.8} L${x - 10} ${EYE_Y - 3.6} C${x - 10} ${EYE_Y - 5} ${x - 10} ${EYE_Y - 6} ${x - 8.6} ${EYE_Y - 6} Z`, fill: lens, fop, stroke: frame, sw: 2.2 });
      } else {
        out.push({ k: 'circle', cx: x, cy: EYE_Y + 0.6, r: 8.8, fill: lens, fop, stroke: frame, sw: 2.2 });
      }
      out.push(S(`M${x - 4.6} ${EYE_Y - 4} L${x - 1.6} ${EYE_Y - 6.2}`, '#FFFFFF', 1.4, 0.55), S(`M${x - 5.2} ${EYE_Y - 1} L${x - 2} ${EYE_Y - 3.6}`, '#FFFFFF', 0.9, 0.4));
    }
    out.push(S(`M${EYE_L + 8.6} ${EYE_Y - 1.4} Q50 ${EYE_Y - 4.2} ${EYE_R - 8.6} ${EYE_Y - 1.4}`, frame, 2));
    out.push(S(`M${EYE_L - 9} ${EYE_Y - 2} L23.2 ${EYE_Y - 3.4} M${EYE_R + 9} ${EYE_Y - 2} L76.8 ${EYE_Y - 3.4}`, frame, 1.8));
  }

  // ——— Couvre-chef ———
  if (hijab) {
    out.push(P('M23.5 50 C22 26 34 14.5 50 14.5 C66 14.5 78 26 76.5 50 C75.5 34 65 22.5 50 22.5 C35 22.5 24.5 34 23.5 50 Z', url('cloth')));
    out.push(P('M25.5 60 C30 75 40 81.5 50 81.5 C60 81.5 70 75 74.5 60 C78 69 82 78 88 92 C78 101 22 101 12 92 C18 78 22 69 25.5 60 Z', url('cloth')));
    out.push(S('M29.5 76 C38 84.5 62 84.5 70.5 76', shade(top, -0.3), 1.2, 0.5), S('M21 86 C32 92.5 44 93.6 52 93', shade(top, -0.3), 1.2, 0.4), S('M30 14 C24 22 21 34 20.6 46', shade(top, 0.35), 1.4, 0.4));
  } else if (m.headwear === 'cap') {
    out.push(P('M22.5 33 C21.5 17 34 7.5 50 7.5 C66 7.5 78.5 17 77.5 33 Z', url('cloth')));
    out.push(S('M50 8 L50 32 M36 10.5 C33 17 32 25 32.5 32 M64 10.5 C67 17 68 25 67.5 32', shade(top, -0.3), 0.9, 0.5));
    out.push(C(50, 8.2, 1.9, shade(top, -0.2)));
    out.push(glow(50, 37.5, 25, 4, '#000000', 0.3));
    out.push(P('M20.5 32 C34 27.5 66 27.5 79.5 32 C81 36.6 74 38.6 50 38.6 C26 38.6 19 36.6 20.5 32 Z', shade(top, -0.16)));
    out.push(S('M22 32.4 C35 28.6 65 28.6 78 32.4', shade(top, 0.3), 1, 0.5));
  } else if (m.headwear === 'beanie') {
    out.push(P('M22 37 C20.5 17 34 5 50 5 C66 5 79.5 17 78 37 Z', url('cloth')));
    out.push(C(50, 4.5, 6, url('knit')));
    out.push(glow(50, 37.5, 25, 3.6, '#000000', 0.28));
    out.push(P('M21 29 C36 25.5 64 25.5 79 29 L79.4 37.4 C64 34 36 34 20.6 37.4 Z', shade(top, -0.14)));
    for (let x = 25; x <= 75; x += 3.6) out.push(S(`M${x.toFixed(1)} ${(28.6 - Math.sin(((x - 25) / 50) * Math.PI) * 2.4).toFixed(2)} L${x.toFixed(1)} ${(36.8 - Math.sin(((x - 25) / 50) * Math.PI) * 2.8).toFixed(2)}`, shade(top, -0.32), 0.8, 0.55));
  }

  return { defs, shapes: out };
}

/** Cadrage : un peu plus serré que la toile, pour que le visage reste lisible en petit. */
export const MEMOJI_VIEWBOX = '5 3 90 90';

/** Le même dessin en texte SVG (aperçus, tests). */
export function memojiSvg(m: Memoji, size = 100, bg?: string): string {
  const { defs, shapes } = memojiArt(m);
  const stops = (s: Stop[]) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
  const g = defs
    .map((d) =>
      d.type === 'radial'
        ? `<radialGradient id="${d.id}" cx="${d.cx}" cy="${d.cy}" r="${d.r}">${stops(d.stops)}</radialGradient>`
        : `<linearGradient id="${d.id}" x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}">${stops(d.stops)}</linearGradient>`,
    )
    .join('');
  const attrs = (s: Shape) =>
    `fill="${s.fill}"${s.op === undefined ? '' : ` opacity="${s.op}"`}${s.fop === undefined ? '' : ` fill-opacity="${s.fop}"`}${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.sw ?? 1}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.tf ? ` transform="${s.tf}"` : ''}`;
  const body = shapes
    .map((s) =>
      s.k === 'path'
        ? `<path d="${s.d}" ${attrs(s)}/>`
        : s.k === 'circle'
          ? `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" ${attrs(s)}/>`
          : `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" ${attrs(s)}/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${MEMOJI_VIEWBOX}">${bg ? `<rect x="-5" y="-5" width="110" height="110" fill="${bg}"/>` : ''}<defs>${g}</defs>${body}</svg>`;
}
