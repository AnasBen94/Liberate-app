/**
 * Avatars personnalisables (façon Duolingo), construits à partir des pièces du pack « 30 Flat Design Avatars » :
 * chaque avatar d'origine a été découpé en coiffure, tenue, barbe, lunettes, yeux, bouche, nez… et toutes les
 * pièces se combinent. Fonctions pures : la config donne une liste de chemins SVG, dessinés par <AvatarView />.
 * Certains objets se débloquent avec le niveau.
 */

import { BASE, BEARDS, BROWS, EARRINGS, EYES, GLASSES, HAIRS, MOUTHS, NOSES, TOPS, type PackItem, type PackPath } from './avatarPack';

export const INK = '#1E1F22';

/** Teintes de peau : [peau, ombre (oreilles, cou), nez, reflets]. Les deux teintes du pack sont la 2e et la 4e. */
const SKIN_TONES: [string, string, string, string][] = [
  ['#FBD5C5', '#F4AE9E', '#EE9082', '#F8C2B3'],
  ['#F4AF9F', '#F6928A', '#F87675', '#F7A29C'],
  ['#E9A27C', '#D9835F', '#CC6F4E', '#E2936C'],
  ['#D77D41', '#B5612A', '#A65424', '#CB6F35'],
  ['#A8602F', '#8C4A20', '#7D401B', '#9C5528'],
  ['#6E3F25', '#5A3019', '#4F2914', '#663920'],
];
export const SKINS = SKIN_TONES.map((t) => t[0]);
/** Couleurs de cheveux (et de barbe, de sourcils). La valeur 0 garde la couleur d'origine de la coiffure. */
export const HAIR_COLORS = ['#002439', '#3A2A20', '#7A4A26', '#FBDF63', '#ED4042', '#56788B', '#DAE1EA', '#7E42B9', '#1E90FF', '#EA259B'];
/** Couleurs de tenue. La valeur 0 garde les couleurs d'origine de la tenue. */
export const TOP_COLORS = ['#7E42B9', '#FFA402', '#1E90FF', '#F83CB6', '#31EC7C', '#F9D11F', '#ED2061', '#003343', '#F4F4F6', '#56788B'];
export const BG_COLORS = ['#9090FB', '#FDD9B4', '#60FFA0', '#99E7FA', '#FBDF63', '#FF6B81', '#B9CFDF', '#A267F8', '#2A2B30', '#F5B82E'];

export interface AvatarConfig {
  skin: number;
  hair: string;
  /** 0 = couleur d'origine, sinon HAIR_COLORS[hairColor - 1]. */
  hairColor: number;
  eyes: string;
  brows: string;
  nose: string;
  mouth: string;
  beard: string;
  glasses: string;
  earrings: string;
  top: string;
  /** 0 = couleurs d'origine, sinon TOP_COLORS[topColor - 1]. */
  topColor: number;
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
  options: Option<string | number>[];
}

const colors = (list: string[], names: string[], levels: Record<number, number> = {}, first = 0): Option<number>[] =>
  list.map((_, i) => ({ value: i + first, label: names[i], level: levels[i + first] }));
const items = (list: PackItem[]): Option<string>[] => list.map((o) => ({ value: o.id, label: o.label, level: o.level }));
const ORIGINE: Option<number> = { value: 0, label: 'D’origine' };

export const CATEGORIES: Category[] = [
  { id: 'skin', label: 'Peau', kind: 'color', options: colors(SKINS, ['Très claire', 'Claire', 'Mate', 'Hâlée', 'Brune', 'Foncée']) },
  { id: 'hair', label: 'Coiffure', kind: 'item', options: items(HAIRS) },
  {
    id: 'hairColor',
    label: 'Couleur',
    kind: 'color',
    options: [ORIGINE, ...colors(HAIR_COLORS, ['Noir', 'Brun', 'Châtain', 'Blond', 'Roux', 'Gris', 'Blanc', 'Violet', 'Bleu', 'Rose'], { 8: 2, 9: 2, 10: 2 }, 1)],
  },
  { id: 'eyes', label: 'Yeux', kind: 'item', options: items(EYES) },
  { id: 'brows', label: 'Sourcils', kind: 'item', options: items(BROWS) },
  { id: 'nose', label: 'Nez', kind: 'item', options: items(NOSES) },
  { id: 'mouth', label: 'Bouche', kind: 'item', options: items(MOUTHS) },
  { id: 'beard', label: 'Barbe', kind: 'item', options: items(BEARDS) },
  { id: 'glasses', label: 'Lunettes', kind: 'item', options: items(GLASSES) },
  { id: 'earrings', label: 'Boucles d’oreilles', kind: 'item', options: items(EARRINGS) },
  { id: 'top', label: 'Tenue', kind: 'item', options: items(TOPS) },
  {
    id: 'topColor',
    label: 'Couleur tenue',
    kind: 'color',
    options: [ORIGINE, ...colors(TOP_COLORS, ['Violet', 'Orange', 'Bleu', 'Rose', 'Vert', 'Jaune', 'Rouge', 'Marine', 'Blanc', 'Gris'], {}, 1)],
  },
  { id: 'bg', label: 'Fond', kind: 'color', options: colors(BG_COLORS, ['Lavande', 'Pêche', 'Menthe', 'Ciel', 'Citron', 'Corail', 'Brume', 'Violet', 'Nuit', 'Or'], { 8: 6, 9: 9 }) },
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
  skin: 1,
  hair: 'meche-courte',
  hairColor: 0,
  eyes: 'classiques',
  brows: 'aucun',
  nose: 'petit',
  mouth: 'grand-rire',
  beard: 'aucune',
  glasses: 'aucunes',
  earrings: 'aucune',
  top: 'sweat-a-capuche',
  topColor: 0,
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
  const pick = (id: CategoryId, everyday = false) => {
    const opts = CATEGORIES.find((c) => c.id === id)!.options.filter((o) => !isLocked(o, level) && (!everyday || !o.level));
    return opts[Math.floor(r() * opts.length)].value;
  };
  const cfg = { ...DEFAULT_AVATAR };
  for (const c of CATEGORIES) (cfg as Record<string, unknown>)[c.id] = pick(c.id);
  // Tirages naturels : les déguisements (objets à débloquer) restent rares, comme barbes, lunettes et bijoux.
  for (const id of ['hair', 'top', 'glasses'] as const) {
    const opt = CATEGORIES.find((c) => c.id === id)!.options.find((o) => o.value === cfg[id]);
    if (opt?.level && r() < 0.8) (cfg as Record<string, unknown>)[id] = pick(id, true);
  }
  if (r() < 0.65 || cfg.hair === 'hijab') cfg.beard = 'aucune';
  if (r() < 0.6) cfg.glasses = 'aucunes';
  if (r() < 0.6) cfg.earrings = 'aucune';
  if (r() < 0.5) cfg.brows = 'aucun';
  if (r() < 0.5) cfg.topColor = 0;
  // Le pack rit aux éclats : la bouche fermée reste rare.
  if (cfg.mouth === 'fermee' && r() < 0.7) cfg.mouth = 'grand-rire';
  if (cfg.hairColor > 7 && r() < 0.7) cfg.hairColor = 0;
  if (cfg.bg === 8 && r() < 0.7) cfg.bg = 0;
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

// ————— Dessin —————

export type Shape = { t: 'path'; d: string; fill: string; fr?: 'evenodd'; tx?: number; ty?: number };

const byId = <T extends PackItem>(list: T[], id: string): T => list.find((o) => o.id === id) ?? list[0];
const pickColor = (list: string[], i: number) => (i > 0 ? list[i - 1] : undefined);

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return `#${[f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** Recolore une famille de couleurs : la première prend la couleur choisie, les autres gardent leur écart de clarté. */
function family(source: string[], target: string | undefined): Record<string, string> {
  if (!target || !source.length) return {};
  const [, ms, ml] = hexToHsl(source[0]);
  const [th, ts, tl] = hexToHsl(target);
  const out: Record<string, string> = { [source[0]]: target };
  for (const c of source.slice(1)) {
    const [, s, l] = hexToHsl(c);
    out[c] = hslToHex(th, Math.min(1, Math.max(0, ts + (s - ms) / 2)), Math.min(0.96, Math.max(0.04, tl + (l - ml))));
  }
  return out;
}

/** Les couleurs d'un groupe de formes, de la plus présente (la première) aux autres. */
const fillsOf = (paths: PackPath[]) => [...new Set(paths.map((p) => p.f).filter((f) => f.startsWith('#')))];

interface Palette {
  skin: [string, string, string, string];
  hair?: string;
  stubble: string;
  hairMap: Record<string, string>;
  topMap: Record<string, string>;
  beardMap: Record<string, string>;
}

function palette(cfg: AvatarConfig): Palette {
  const hair = byId(HAIRS, cfg.hair);
  const top = byId(TOPS, cfg.top);
  const beard = byId(BEARDS, cfg.beard);
  const chosen = pickColor(HAIR_COLORS, cfg.hairColor);
  // Barbe et sourcils suivent la couleur choisie, sinon celle de la coiffure.
  const hairTone = chosen ?? hair.hc[0];
  const skin = SKIN_TONES[cfg.skin] ?? SKIN_TONES[1];
  return {
    skin,
    hair: hairTone,
    stubble: mix(skin[0], hairTone ?? '#7B5D58', 0.3),
    hairMap: family(hair.hc, chosen),
    topMap: family(top.tc, pickColor(TOP_COLORS, cfg.topColor)),
    beardMap: family(fillsOf([...beard.back, ...beard.under, ...beard.over]), hairTone),
  };
}

function paint(f: string, pal: Palette, map: Record<string, string>): string {
  switch (f) {
    case 'S':
      return pal.skin[0];
    case 'S2':
      return pal.skin[1];
    case 'S3':
      return pal.skin[2];
    case 'S4':
      return pal.skin[3];
    case 'S5':
      return pal.stubble;
    case 'H':
      return pal.hair ?? '#002439';
    default:
      return map[f] ?? f;
  }
}

const shapeOf = (p: PackPath, fill: string, tx = 0, ty = 0): Shape => ({
  t: 'path',
  d: p.d,
  fill,
  ...(p.r ? { fr: 'evenodd' as const } : {}),
  ...(tx || ty ? { tx: Math.round(tx * 10) / 10, ty: Math.round(ty * 10) / 10 } : {}),
});

/** Couleur d'une pastille de l'éditeur ; « D'origine » montre la couleur de la pièce choisie. */
export function swatchColor(cat: CategoryId, value: number, cfg: AvatarConfig): string | undefined {
  switch (cat) {
    case 'skin':
      return SKINS[value];
    case 'bg':
      return BG_COLORS[value];
    case 'hairColor':
      return value > 0 ? HAIR_COLORS[value - 1] : (byId(HAIRS, cfg.hair).hc[0] ?? '#002439');
    case 'topColor':
      return value > 0 ? TOP_COLORS[value - 1] : byId(TOPS, cfg.top).tc[0];
    default:
      return undefined;
  }
}

/** Les formes de l'avatar, du fond vers l'avant. */
export function avatarShapes(cfg: AvatarConfig): Shape[] {
  const pal = palette(cfg);
  const hair = byId(HAIRS, cfg.hair);
  const top = byId(TOPS, cfg.top);
  const beard = byId(BEARDS, cfg.beard);
  const rings = byId(EARRINGS, cfg.earrings);
  // La tête se place comme sur l'avatar d'origine de la tenue.
  const hx = top.dx;
  const hy = top.dy;
  const out: Shape[] = [];
  const head = (list: PackPath[], map: Record<string, string> = {}) => {
    for (const p of list) out.push(shapeOf(p, paint(p.f, pal, map), hx, hy));
  };

  for (const e of hair.back) {
    if (e === '@body') {
      for (const p of top.b0) out.push(shapeOf(p, paint(p.f, pal, pal.topMap)));
    } else if (e === '@neck') {
      if (!top.noNeck) head([BASE.neck]);
    } else {
      head([e], pal.hairMap);
      // Les boucles d'oreilles suivent l'oreille : une mèche qui la cache les cache aussi.
      const ear = e.ear && hair.ears?.[e.ear];
      if (e.ear && ear) {
        for (const p of rings.shapes.filter((s) => s.ear === e.ear)) out.push(shapeOf(p, paint(p.f, pal, {}), hx + ear[0], hy + ear[1]));
      }
    }
  }
  head(beard.back, pal.beardMap);
  head(hair.face ?? [BASE.face], pal.hairMap);
  for (const p of top.b1) out.push(shapeOf(p, paint(p.f, pal, pal.topMap)));
  head(byId(NOSES, cfg.nose).shapes);
  head(byId(EYES, cfg.eyes).shapes);
  head(byId(BROWS, cfg.brows).shapes);
  head(beard.under, pal.beardMap);
  head(byId(MOUTHS, cfg.mouth).shapes);
  head(beard.over, pal.beardMap);
  head(hair.front, pal.hairMap);
  head(byId(GLASSES, cfg.glasses).shapes);
  return out;
}

/** L'avatar en SVG autonome (partage, export). */
export function avatarSvg(cfg: AvatarConfig, size = 200): string {
  const body = avatarShapes(cfg)
    .map((s) => `<path d="${s.d}" fill="${s.fill}"${s.fr ? ' fill-rule="evenodd"' : ''}${s.tx || s.ty ? ` transform="translate(${s.tx ?? 0} ${s.ty ?? 0})"` : ''}/>`)
    .join('');
  const bg = BG_COLORS[cfg.bg] ?? BG_COLORS[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200"><defs><clipPath id="a"><circle cx="100" cy="100" r="100"/></clipPath></defs><circle cx="100" cy="100" r="100" fill="${bg}"/><g clip-path="url(#a)">${body}</g></svg>`;
}
