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

const GESTURE_LABELS: Record<string, string> = {
  '1': 'Téléphone', '2': 'Main', '3': 'OK', '4': 'Doigt levé', '5': 'OK bras long', '7': 'Doigt bras long', '9': 'Coucou', '10': 'Coucou à deux mains', '11': 'Coucou et OK', '12': 'Coucou et doigt',
};

export const CATEGORIES: Category[] = [
  { id: 'hair', label: 'Coiffure', kind: 'item', options: items('hair', 'Coiffure', 44, { none: 'Crâne rasé' }) },
  { id: 'eyes', label: 'Yeux', kind: 'item', face: true, options: eyeOptions() },
  { id: 'brows', label: 'Sourcils', kind: 'item', face: true, options: items('brows', 'Sourcils', 13, { none: 'Aucun' }) },
  { id: 'lips', label: 'Bouche', kind: 'item', face: true, options: items('lips', 'Bouche', 30) },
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
  ['lips', 'lips'],
  ['beard', 'beard'],
  ['nose', 'nose'],
  ['eyes', 'eyes'],
  ['brows', 'brows'],
  ['accessories', 'accessory'],
  ['gesture', 'gesture'],
];

/** Centre de la bouche pour laquelle les barbes du pack ont été dessinées. */
const MOUTH_REF: [number, number] = [940, 752];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Décalage de la barbe et de la moustache pour suivre la bouche choisie (sourire en coin, bouche grande
 * ouverte…). Bornée pour que la moustache ne monte pas sur le nez ni ne quitte le visage.
 */
export function beardShift(lips: string): [number, number] {
  const c = NOTIONISTS.lips.items.find((i) => i.id === lips)?.c;
  if (!c) return [0, 0];
  return [Math.round(clamp(c[0] - MOUTH_REF[0], -45, 20)), Math.round(clamp(c[1] - MOUTH_REF[1], -12, 22))];
}

/** Barbes qui entourent la bouche (collier, bouc…) : la bouche passe devant, détourée de blanc. */
const FULL_BEARDS = new Set(['1', '2', '8', '11', '12']);

/** Silhouette blanche élargie d'une pièce : découpe la barbe autour de la bouche. */
const halo = (svg: string) =>
  svg
    .replace(/fill="#000000"/g, 'fill="#FFFFFF"')
    .replace(/stroke="(#000000|none)"/g, 'stroke="#FFFFFF"')
    .replace(/stroke-width="[^"]*"/g, 'stroke-width="22"');

/** Le dessin de l'avatar (sans fond), du fond vers l'avant, en coordonnées de la toile du pack. */
export function avatarMarkup(cfg: AvatarConfig): string {
  const full = FULL_BEARDS.has(cfg.beard);
  const order = full
    ? LAYERS.map(([l, k]) => (l === 'lips' ? (['beard', 'beard'] as const) : l === 'beard' ? (['lips', 'lips'] as const) : ([l, k] as const)))
    : LAYERS;
  let out = '';
  for (const [layer, key] of order) {
    const l = NOTIONISTS[layer];
    const id = key ? String(cfg[key]) : l.items[0].id;
    const part = l.items.find((i) => i.id === id);
    if (!part) continue;
    let [x, y] = l.pos;
    if (layer === 'beard') {
      const [dx, dy] = beardShift(cfg.lips);
      x += dx;
      y += dy;
    }
    if (layer === 'lips' && full) {
      out += `<g transform="translate(${x} ${y})" stroke="#FFFFFF" stroke-width="22" stroke-linejoin="round" stroke-linecap="round">${halo(part.svg)}</g>`;
    }
    out += `<g transform="translate(${x} ${y})">${part.svg}</g>`;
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
