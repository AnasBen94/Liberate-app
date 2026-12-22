/**
 * Avatar façon « Memoji » : un visage dessiné et personnalisable (peau, coiffure, yeux, bouche,
 * barbe, lunettes, couvre-chef, haut). Dessin original, en volume léger (dégradés doux, reflets).
 *
 * Ce fichier ne dépend d'aucun composant : il décrit le dessin comme une liste de formes SVG (toile 100 × 100),
 * que `components/memoji.tsx` affiche avec react-native-svg et que `scripts/memoji/preview.ts`
 * transforme en image pour vérifier le rendu. Le fond reste transparent : c'est la couleur de profil.
 */

import { isPortrait, type PortraitId } from './portraits';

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
  /** Avatar 3D prêt à choisir (nom de l'image intégrée à l'appli). Il passe avant l'image de l'Atelier. */
  portrait?: PortraitId;
  /** Réglages de l'Atelier (JSON), pour retoucher son avatar sur un autre téléphone. */
  atelier?: string;
}

/** Les réglages de l'Atelier restent petits (40 choix et quelques décalages) : au-delà, on les ignore. */
export const ATELIER_MAX = 1200;

export function storedLook(mode: PicMode, memoji: Memoji | null | undefined, atelier?: string | null, portrait?: string | null): StoredLook {
  const look: StoredLook = { v: 2, mode, memoji: memoji ?? null };
  if (atelier && atelier.length <= ATELIER_MAX) look.atelier = atelier;
  if (isPortrait(portrait)) look.portrait = portrait;
  return look;
}

/** Lit `profiles.avatar`. Les anciens avatars (v1) et tout le reste sont ignorés. */
export function readLook(x: unknown): { mode: PicMode | null; memoji: Memoji | null; atelier: string | null; portrait: PortraitId | null } {
  if (!x || typeof x !== 'object') return { mode: null, memoji: null, atelier: null, portrait: null };
  const o = x as Record<string, unknown>;
  if (o.v !== 2) return { mode: null, memoji: null, atelier: null, portrait: null };
  const atelier = typeof o.atelier === 'string' && o.atelier.length <= ATELIER_MAX ? o.atelier : null;
  return { mode: PIC_MODES.includes(o.mode as PicMode) ? (o.mode as PicMode) : null, memoji: normalizeMemoji(o.memoji), atelier, portrait: isPortrait(o.portrait) ? o.portrait : null };
}

/** Les champs d'un ami lus depuis `profiles.avatar`. */
export function lookOf(x: unknown): { picMode: PicMode | null; memoji: Memoji | null; portrait: PortraitId | null } {
  // Les réglages de l'Atelier ne servent qu'à la personne elle-même : on ne les garde pas pour ses amis.
  const l = readLook(x);
  return { picMode: l.mode, memoji: l.memoji, portrait: l.portrait };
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

export type Shape =
  | { k: 'path'; d: string; fill: string; op?: number; stroke?: string; sw?: number }
  | { k: 'circle'; cx: number; cy: number; r: number; fill: string; op?: number; stroke?: string; sw?: number }
  | { k: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; op?: number; stroke?: string; sw?: number };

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
const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const P = (d: string, fill: string, op?: number): Shape => ({ k: 'path', d, fill, op });
const S = (d: string, stroke: string, sw: number, op?: number): Shape => ({ k: 'path', d, fill: 'none', stroke, sw, op });
const C = (cx: number, cy: number, r: number, fill: string, op?: number): Shape => ({ k: 'circle', cx, cy, r, fill, op });
const E = (cx: number, cy: number, rx: number, ry: number, fill: string, op?: number): Shape => ({ k: 'ellipse', cx, cy, rx, ry, fill, op });

const HEAD = 'M50 17 C66 17 75 28 75 44 C75 59 66 73 50 74 C34 73 25 59 25 44 C25 28 34 17 50 17 Z';
const EYE_L = 40.5;
const EYE_R = 59.5;
const EYE_Y = 46;

/** Boucles posées en arc (cheveux bouclés, afro). */
function curls(cx: number, cy: number, rad: number, from: number, to: number, n: number, r: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    d += `M${(x - r).toFixed(2)} ${y.toFixed(2)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z `;
  }
  return d;
}

/** Cheveux : ce qui passe derrière la tête, et ce qui est posé devant (frange, mèches). */
function hairParts(h: Hair): { back: string[]; front: string[] } {
  switch (h) {
    case 'bald':
      return { back: [], front: [] };
    case 'buzz':
      return { back: [], front: ['M26 40 C25 24 36 15.5 50 15.5 C64 15.5 75 24 74 40 C71 31 63 26.5 50 26.5 C37 26.5 29 31 26 40 Z'] };
    case 'short':
      return {
        back: [],
        front: ['M24.5 42 C22 22 34 11 50 11 C66 11 78 22 75.5 42 C74 34 71 29 66 26 C58 30 43 30.5 35 26.5 C30 29 26.5 34 24.5 42 Z'],
      };
    case 'quiff':
      return {
        back: [],
        front: ['M24.5 42 C21 25 29 11 44 8 C56 5.5 69 8 74 17 C78.5 25 77 34 75.5 42 C73 33 68 28 61 26.5 C64 21 59 18 53 20 C45 23 35 24 29 31 C26.5 34.5 25.2 38 24.5 42 Z'],
      };
    case 'curly':
      return {
        back: [curls(50, 38, 25, 165, 375, 11, 6.2)],
        front: ['M25 41 C24 24 35 13 50 13 C65 13 76 24 75 41 C72 33 66 28 58 27 C52 30 47 30 42 27 C34 28 28 33 25 41 Z', curls(50, 34, 21, 195, 345, 8, 5.6)],
      };
    case 'afro':
      return {
        back: ['M50 3 C73 3 87 17 87 37 C87 52 82 61 74 66 C66 70 34 70 26 66 C18 61 13 52 13 37 C13 17 27 3 50 3 Z'],
        front: ['M25.5 42 C24 26 34 17 50 17 C66 17 76 26 74.5 42 C72 33 63 27 50 27 C37 27 28 33 25.5 42 Z', curls(50, 30, 22, 200, 340, 7, 5)],
      };
    case 'long':
      return {
        back: ['M21 46 C19 20 33 9 50 9 C67 9 81 20 79 46 L81 84 C74 89 65 88 61 81 L39 81 C35 88 26 89 19 84 Z'],
        front: [
          'M24 44 C21.5 22 35 10 52 10 C69 10 80 24 76 45 C72.5 35 66 27 55 24.5 C46 30 34 30.5 27.5 36 C25.8 38.5 24.7 41 24 44 Z',
          'M24.2 38 C21 52 22 64 26 74 L30 74 C27 62 27.5 50 29.5 40 Z',
          'M75.8 38 C79 52 78 64 74 74 L70 74 C73 62 72.5 50 70.5 40 Z',
        ],
      };
    case 'bob':
      return {
        back: ['M20.5 45 C19.5 20 34 9 50 9 C66 9 80.5 20 79.5 45 L80 66 C77 71 71 71 68.5 66 L31.5 66 C29 71 23 71 20 66 Z'],
        front: ['M23.5 48 C21.5 22 34 10.5 50 10.5 C66 10.5 78.5 22 76.5 48 C75.5 41 74.5 35.5 72.5 32 C64 34.5 36 34.5 27.5 32 C25.5 35.5 24.5 41 23.5 48 Z'],
      };
    case 'bun':
      return {
        back: ['M50 -1 C56 -1 60 3.5 60 9 C60 14.5 56 18 50 18 C44 18 40 14.5 40 9 C40 3.5 44 -1 50 -1 Z'],
        front: ['M25 41 C24 23 36 13 50 13 C64 13 76 23 75 41 C72 31 63 24.5 50 24.5 C37 24.5 28 31 25 41 Z'],
      };
    case 'braids': {
      let left = '';
      let right = '';
      for (let i = 0; i < 6; i++) {
        const y = 52 + i * 6.4;
        left += `M${23 - 4.2} ${y} a4.2 3.6 0 1 0 8.4 0 a4.2 3.6 0 1 0 -8.4 0 Z `;
        right += `M${77 - 4.2} ${y} a4.2 3.6 0 1 0 8.4 0 a4.2 3.6 0 1 0 -8.4 0 Z `;
      }
      return {
        back: ['M22 46 C20 21 34 10 50 10 C66 10 80 21 78 46 L78 52 L22 52 Z', left, right],
        front: [
          'M24.5 42 C22.5 23 35 12 50 12 C65 12 77.5 23 75.5 42 C73 33 67 28 59 26 C54 29 46 29 41 26 C33 28 27 33 24.5 42 Z',
          'M41 26.2 L43.5 13 M50 28 L50 12.3 M59 26.2 L56.5 13',
        ],
      };
    }
  }
}

/** Le dessin complet d'un avatar, prêt à afficher. `uid` rend les dégradés uniques sur une même page. */
export function memojiArt(m: Memoji, uid = `mj${hashString(JSON.stringify(m)).toString(36)}`): Art {
  const skin = SKINS[m.skin] ?? SKINS[1];
  const hair = HAIR_COLORS[m.hairColor]?.color ?? HAIR_COLORS[1].color;
  const top = TOP_COLORS[m.top] ?? TOP_COLORS[0];
  const iris = EYE_COLORS[m.eyeColor] ?? EYE_COLORS[0];
  const dark = shade(skin, -0.62);
  const lip = shade(skin, luminance(skin) > 0.6 ? -0.32 : -0.42);
  const id = (s: string) => `${uid}-${s}`;
  const url = (s: string) => `url(#${id(s)})`;
  const hijab = m.headwear === 'hijab';

  const defs: Gradient[] = [
    { id: id('skin'), type: 'radial', cx: 0.42, cy: 0.36, r: 0.7, stops: [[0, shade(skin, 0.18)], [0.55, skin], [1, shade(skin, -0.14)]] },
    { id: id('neck'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, shade(skin, -0.22)], [0.6, shade(skin, -0.08)]] },
    { id: id('hair'), type: 'linear', x1: 0.2, y1: 0, x2: 0.8, y2: 1, stops: [[0, shade(hair, 0.2)], [0.5, hair], [1, shade(hair, -0.22)]] },
    { id: id('top'), type: 'linear', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, shade(top, 0.14)], [1, shade(top, -0.16)]] },
    { id: id('iris'), type: 'radial', cx: 0.5, cy: 0.62, r: 0.6, stops: [[0, shade(iris, 0.38)], [0.7, iris], [1, shade(iris, -0.35)]] },
    { id: id('blush'), type: 'radial', cx: 0.5, cy: 0.5, r: 0.5, stops: [[0, '#FF7C8A', 0.42], [1, '#FF7C8A', 0]] },
    { id: id('cloth'), type: 'radial', cx: 0.45, cy: 0.3, r: 0.75, stops: [[0, shade(top, 0.18)], [0.6, top], [1, shade(top, -0.2)]] },
  ];

  const out: Shape[] = [];
  const hp = hairParts(m.hair);
  const hasHair = !hijab && m.headwear !== 'beanie';

  // Haut (épaules) et col.
  out.push(P('M10 101 C10 87 24 79.5 37 77.5 L63 77.5 C76 79.5 90 87 90 101 Z', url('top')));
  if (!hijab) out.push(S('M40 78 C43 83.5 57 83.5 60 78', shade(top, -0.3), 1.4, 0.6));

  // Derrière la tête : voile, ou cheveux longs.
  if (hijab) {
    out.push(P('M17 52 C15 21 31 7.5 50 7.5 C69 7.5 85 21 83 52 C83 66 79 78 72 86 L28 86 C21 78 17 66 17 52 Z', url('cloth')));
  } else {
    for (const d of hp.back) if (m.headwear !== 'beanie' || m.hair === 'long' || m.hair === 'braids' || m.hair === 'bob') out.push(P(d, url('hair')));
  }

  // Cou, oreilles, visage.
  if (!hijab) {
    out.push(P('M41 64 L41 80 C45 83.5 55 83.5 59 80 L59 64 Z', url('neck')));
    out.push(E(25.5, 47, 4.2, 6.2, shade(skin, -0.06)), E(74.5, 47, 4.2, 6.2, shade(skin, -0.06)));
    out.push(E(25.8, 47, 2, 3.4, shade(skin, -0.2), 0.5), E(74.2, 47, 2, 3.4, shade(skin, -0.2), 0.5));
  }
  // Ombre douce du menton sur le cou.
  if (!hijab) out.push(E(50, 73.5, 9.5, 4.2, shade(skin, -0.3), 0.45));
  out.push(P(HEAD, url('skin')));

  // Joues, taches de rousseur.
  out.push(E(34, 57, 6, 4, url('blush')), E(66, 57, 6, 4, url('blush')));
  if (m.freckles) {
    const f = shade(skin, -0.38);
    for (const [x, y] of [[32, 54], [35, 55.5], [33.5, 57.5], [37, 53.8], [68, 54], [65, 55.5], [66.5, 57.5], [63, 53.8]] as const) out.push(C(x, y, 0.65, f, 0.7));
  }

  // Barbe (sous la bouche).
  if (m.beard === 'stubble') {
    out.push(P('M27 50 C28 63 36 73 50 74 C64 73 72 63 73 50 C70 58 66 62 60 63 C56 66 44 66 40 63 C34 62 30 58 27 50 Z', hair, 0.28));
  } else if (m.beard === 'full') {
    out.push(P('M25.5 47 C25.5 64 35 76.5 50 77 C65 76.5 74.5 64 74.5 47 C72 56 67.5 60.5 61.5 61.5 C57 66.5 43 66.5 38.5 61.5 C32.5 60.5 28 56 25.5 47 Z', url('hair')));
  } else if (m.beard === 'goatee') {
    out.push(P('M43.5 67 C44.5 73.5 55.5 73.5 56.5 67 C54 69.2 46 69.2 43.5 67 Z', url('hair')));
  }

  // Nez : une ombre douce et un reflet.
  out.push(P('M47 56.5 C48.2 58.6 51.8 58.6 53 56.5 C52.4 58.9 47.6 58.9 47 56.5 Z', shade(skin, -0.3), 0.55));
  out.push(E(50, 54.2, 2.6, 2.2, shade(skin, -0.12), 0.35), E(49.3, 52.8, 1, 1.4, '#FFFFFF', 0.25));

  // Bouche.
  const mouthOpen = (d: string, teeth: string, tongue: Shape) => {
    out.push(P(d, '#5B1E24'), P(teeth, '#FFFFFF'), tongue);
  };
  switch (m.mouth) {
    case 'smile':
      out.push(S('M43 62.2 Q50 68 57 62.2', lip, 1.9));
      out.push(S('M42.2 61.6 Q42.6 62.6 43.4 62.6', lip, 1.2, 0.7), S('M57.8 61.6 Q57.4 62.6 56.6 62.6', lip, 1.2, 0.7));
      break;
    case 'grin':
      mouthOpen('M42 61.2 Q50 62 58 61.2 Q57 70.5 50 70.5 Q43 70.5 42 61.2 Z', 'M43.4 61.7 Q50 62.4 56.6 61.7 L56.1 64 Q50 64.9 43.9 64 Z', E(50, 68.6, 3.8, 1.7, '#E8737A'));
      break;
    case 'laugh':
      mouthOpen('M40 60 Q50 61.2 60 60 Q59 73 50 73 Q41 73 40 60 Z', 'M41.6 60.6 Q50 61.7 58.4 60.6 L57.8 63.4 Q50 64.4 42.2 63.4 Z', E(50, 70.4, 5.2, 2.4, '#E8737A'));
      break;
    case 'smirk':
      out.push(S('M44 64 Q51 66.2 57.5 60.8', lip, 1.9));
      break;
    case 'calm':
      out.push(S('M45 63.4 Q50 65 55 63.4', lip, 1.9));
      break;
    case 'o':
      out.push(E(50, 64.2, 2.8, 3.3, '#5B1E24'), E(50, 65.6, 1.8, 1.4, '#E8737A'));
      break;
  }

  // Moustache (au-dessus de la bouche).
  if (m.beard === 'mustache' || m.beard === 'goatee' || m.beard === 'full') {
    out.push(P('M41.5 61.6 C44 57.6 47.8 58.4 50 59.6 C52.2 58.4 56 57.6 58.5 61.6 C55.5 61.2 52.6 61.4 50 61 C47.4 61.4 44.5 61.2 41.5 61.6 Z', url('hair')));
  }

  // Yeux.
  const openEye = (x: number, lashes: boolean) => {
    out.push(E(x, EYE_Y, 6, 6.6, '#FFFFFF'));
    out.push(P(`M${x - 6} ${EYE_Y} C${x - 6} ${EYE_Y + 4.6} ${x + 6} ${EYE_Y + 4.6} ${x + 6} ${EYE_Y} C${x + 5} ${EYE_Y + 6.4} ${x - 5} ${EYE_Y + 6.4} ${x - 6} ${EYE_Y} Z`, '#D9DDE6', 0.6));
    out.push(C(x, EYE_Y + 0.6, 4.3, url('iris')));
    out.push(C(x, EYE_Y + 0.8, 2.1, '#141218'));
    out.push(C(x + 1.6, EYE_Y - 1.2, 1.25, '#FFFFFF'), C(x - 1.4, EYE_Y + 2.4, 0.55, '#FFFFFF', 0.8));
    out.push(S(`M${x - 6.4} ${EYE_Y - 0.6} C${x - 5} ${EYE_Y - 7.6} ${x + 5} ${EYE_Y - 7.6} ${x + 6.4} ${EYE_Y - 0.6}`, dark, lashes ? 1.7 : 1.1));
    if (lashes) {
      const s = x < 50 ? -1 : 1;
      out.push(S(`M${x + s * 5.2} ${EYE_Y - 4} l${s * 2} -1.6 M${x + s * 6.2} ${EYE_Y - 2} l${s * 2.2} -0.8`, dark, 1.2));
    }
  };
  const closedEye = (x: number) => out.push(S(`M${x - 5} ${EYE_Y + 1} Q${x} ${EYE_Y - 4.5} ${x + 5} ${EYE_Y + 1}`, dark, 1.9));
  const sleepyEye = (x: number) => {
    openEye(x, false);
    out.push(P(`M${x - 6.6} ${EYE_Y} C${x - 6} ${EYE_Y - 8.4} ${x + 6} ${EYE_Y - 8.4} ${x + 6.6} ${EYE_Y} C${x + 3} ${EYE_Y - 1.2} ${x - 3} ${EYE_Y - 1.2} ${x - 6.6} ${EYE_Y} Z`, shade(skin, -0.05)));
    out.push(S(`M${x - 6.4} ${EYE_Y - 0.2} C${x - 3} ${EYE_Y - 1.3} ${x + 3} ${EYE_Y - 1.3} ${x + 6.4} ${EYE_Y - 0.2}`, dark, 1.2));
  };
  if (m.eyes === 'happy') {
    closedEye(EYE_L);
    closedEye(EYE_R);
  } else if (m.eyes === 'wink') {
    openEye(EYE_L, false);
    closedEye(EYE_R);
  } else if (m.eyes === 'sleepy') {
    sleepyEye(EYE_L);
    sleepyEye(EYE_R);
  } else {
    openEye(EYE_L, m.eyes === 'lashes');
    openEye(EYE_R, m.eyes === 'lashes');
  }

  // Sourcils, de la couleur des cheveux (un peu plus foncés).
  const brow = m.hair === 'bald' && m.beard === 'none' ? shade(skin, -0.45) : shade(hair, -0.1);
  const browPath = (x: number, s: 1 | -1) => {
    const inner = x + s * 5.5;
    const outer = x - s * 6.5;
    switch (m.brows) {
      case 'straight':
        return S(`M${outer} 36.4 L${inner} 35.8`, brow, 2.2);
      case 'raised':
        return S(`M${outer} 36 Q${x} 30.2 ${inner} 34`, brow, 2);
      case 'thick':
        return P(`M${outer} 37 Q${x} 31.4 ${inner} 34.6 L${inner} 37 Q${x} 34.4 ${outer} 38.6 Z`, brow);
      default:
        return S(`M${outer} 37 Q${x} 32.4 ${inner} 35.4`, brow, 2);
    }
  };
  out.push(browPath(EYE_L, 1), browPath(EYE_R, -1));

  // Cheveux devant, avec un reflet.
  if (hasHair) {
    hp.front.forEach((d, i) => {
      if (m.hair === 'braids' && i === 1) out.push(S(d, shade(hair, -0.4), 0.9, 0.6));
      else out.push(P(d, url('hair')));
    });
    if (hp.front.length && m.hair !== 'buzz') out.push(P('M36 20 C41 15.5 50 14.6 56 16 C50 16.4 42 18.2 37.5 21.6 Z', '#FFFFFF', 0.22));
  } else if (m.headwear === 'beanie' && (m.hair === 'long' || m.hair === 'bob' || m.hair === 'braids')) {
    out.push(P('M24.2 38 C21 52 22 64 26 74 L30 74 C27 62 27.5 50 29.5 40 Z', url('hair')), P('M75.8 38 C79 52 78 64 74 74 L70 74 C73 62 72.5 50 70.5 40 Z', url('hair')));
  }

  // Lunettes.
  if (m.glasses !== 'none') {
    const frame = m.glasses === 'sun' ? '#17171C' : '#2A2730';
    const lens = (x: number): Shape =>
      m.glasses === 'square'
        ? { k: 'path', d: `M${x - 8} ${EYE_Y - 6} h16 a2.5 2.5 0 0 1 2.5 2.5 v7 a4 4 0 0 1 -4 4 h-13 a4 4 0 0 1 -4 -4 v-7 a2.5 2.5 0 0 1 2.5 -2.5 Z`, fill: '#FFFFFF', op: 0.12, stroke: frame, sw: 1.8 }
        : { k: 'circle', cx: x, cy: EYE_Y + 0.5, r: 8.6, fill: m.glasses === 'sun' ? '#17171C' : '#FFFFFF', op: m.glasses === 'sun' ? 0.88 : 0.12, stroke: frame, sw: 1.8 };
    out.push(lens(EYE_L), lens(EYE_R));
    out.push(S(`M${EYE_L + 8.4} ${EYE_Y - 1} Q50 ${EYE_Y - 3.4} ${EYE_R - 8.4} ${EYE_Y - 1}`, frame, 1.8));
    out.push(S(`M${EYE_L - 8.6} ${EYE_Y - 1.4} L26 ${EYE_Y - 2.4} M${EYE_R + 8.6} ${EYE_Y - 1.4} L74 ${EYE_Y - 2.4}`, frame, 1.6));
    if (m.glasses === 'sun') out.push(S(`M${EYE_L - 4} ${EYE_Y - 3} l3 -2 M${EYE_R - 4} ${EYE_Y - 3} l3 -2`, '#FFFFFF', 1.2, 0.45));
  }

  // Couvre-chef.
  if (m.headwear === 'hijab') {
    out.push(P('M25 46 C23.5 25 35.5 15.5 50 15.5 C64.5 15.5 76.5 25 75 46 C73 31 63 23 50 23 C37 23 27 31 25 46 Z', url('cloth')));
    out.push(P('M27 64 C33 76 41 80.5 50 80.5 C59 80.5 67 76 73 64 C76 70 80 76 86 90 C76 99 24 99 14 90 C20 76 24 70 27 64 Z', url('cloth')));
    out.push(S('M33 74 C40 80 60 80 67 74', shade(top, -0.3), 1.1, 0.5));
  } else if (m.headwear === 'cap') {
    out.push(P('M24.5 35 C24 19 36 10 50 10 C64 10 76 19 75.5 35 Z', url('top')));
    out.push(P('M22.5 34.5 Q50 28.5 77.5 34.5 Q79 40 50 39 Q21 40 22.5 34.5 Z', shade(top, -0.22)));
    out.push(C(50, 10.6, 1.8, shade(top, -0.25)), S('M50 11 L50 34', shade(top, -0.25), 0.9, 0.5));
  } else if (m.headwear === 'beanie') {
    out.push(P('M23.5 37 C22.5 18 35 7 50 7 C65 7 77.5 18 76.5 37 Z', url('top')));
    out.push(P('M22.5 31.5 Q50 27.5 77.5 31.5 L77.5 39 Q50 35 22.5 39 Z', shade(top, -0.18)));
    out.push(S('M32 30 L32 36.4 M41 29 L41 35.4 M50 28.8 L50 35.2 M59 29 L59 35.4 M68 30 L68 36.4', shade(top, -0.34), 0.9, 0.6));
    out.push(C(50, 6, 5, shade(top, 0.1)));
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
    `fill="${s.fill}"${s.op === undefined ? '' : ` opacity="${s.op}"`}${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.sw ?? 1}" stroke-linecap="round" stroke-linejoin="round"` : ''}`;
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
