/**
 * Avatars personnalisables (façon Duolingo), en aplat : couleurs franches, formes géométriques
 * simples, aucun contour, grand sourire. Fonctions pures : la config donne une liste de formes SVG,
 * dessinées ensuite par le composant <Avatar />. Certains objets se débloquent avec le niveau.
 */

export const INK = '#1E1F22';

export const SKINS = ['#FFE3CC', '#F7CBA4', '#E4A97A', '#C4844F', '#8E5A35', '#5B3923'];
export const HAIR_COLORS = ['#12233A', '#3A2A20', '#7A4A26', '#F7CB2E', '#E0502E', '#C3CCD6', '#7C39D6', '#3D7BFF', '#F0559B'];
export const TOP_COLORS = ['#7C39D6', '#FF6A2B', '#2F7BF5', '#FF45A8', '#22B86A', '#FFC21A', '#24324A', '#F4F4F6', '#8C96A6'];
export const BG_COLORS = ['#A99CFF', '#FFB78A', '#5EE6A0', '#86E0F5', '#FFDB4D', '#FF9FC4', '#2A2B30', '#F5B82E'];

export type Hair = 'boucles' | 'court' | 'meche' | 'rase' | 'chauve' | 'long' | 'afro' | 'chignon' | 'tresses' | 'queue';
export type Eyes = 'points' | 'sourire' | 'clin' | 'grands' | 'calmes';
export type Brows = 'normaux' | 'epais' | 'determines' | 'aucun';
export type Mouth = 'sourire' | 'grand' | 'neutre' | 'malicieux';
export type Beard = 'aucune' | 'moustache' | 'courte' | 'pleine';
export type Glasses = 'aucunes' | 'rondes' | 'carrees' | 'soleil';
export type Top = 'tshirt' | 'sweat' | 'debardeur' | 'chemise' | 'maillot';
export type Hat = 'aucun' | 'casquette' | 'bonnet' | 'bandeau' | 'casque' | 'foulard' | 'couronne';

export interface AvatarConfig {
  skin: number;
  hair: Hair;
  hairColor: number;
  eyes: Eyes;
  brows: Brows;
  mouth: Mouth;
  beard: Beard;
  glasses: Glasses;
  top: Top;
  topColor: number;
  hat: Hat;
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

const colors = (list: string[], names: string[], levels: Record<number, number> = {}): Option<number>[] => list.map((_, i) => ({ value: i, label: names[i], level: levels[i] }));

export const CATEGORIES: Category[] = [
  { id: 'skin', label: 'Peau', kind: 'color', options: colors(SKINS, ['Très claire', 'Claire', 'Mate', 'Hâlée', 'Brune', 'Foncée']) },
  {
    id: 'hair',
    label: 'Coiffure',
    kind: 'item',
    options: [
      { value: 'boucles', label: 'Bouclés' },
      { value: 'court', label: 'Courts' },
      { value: 'meche', label: 'Mèche' },
      { value: 'rase', label: 'Rasés' },
      { value: 'chauve', label: 'Sans' },
      { value: 'long', label: 'Longs' },
      { value: 'afro', label: 'Afro' },
      { value: 'chignon', label: 'Chignon' },
      { value: 'tresses', label: 'Tresses' },
      { value: 'queue', label: 'Queue' },
    ],
  },
  { id: 'hairColor', label: 'Couleur', kind: 'color', options: colors(HAIR_COLORS, ['Noir', 'Brun', 'Châtain', 'Blond', 'Roux', 'Gris', 'Violet', 'Bleu', 'Rose'], { 6: 2, 7: 2, 8: 2 }) },
  {
    id: 'eyes',
    label: 'Yeux',
    kind: 'item',
    options: [
      { value: 'points', label: 'Classiques' },
      { value: 'grands', label: 'Grands' },
      { value: 'sourire', label: 'Rieurs' },
      { value: 'calmes', label: 'Zen' },
      { value: 'clin', label: 'Clin d’œil', level: 2 },
    ],
  },
  {
    id: 'brows',
    label: 'Sourcils',
    kind: 'item',
    options: [
      { value: 'normaux', label: 'Fins' },
      { value: 'epais', label: 'Épais' },
      { value: 'determines', label: 'Déterminés' },
      { value: 'aucun', label: 'Aucun' },
    ],
  },
  {
    id: 'mouth',
    label: 'Bouche',
    kind: 'item',
    options: [
      { value: 'sourire', label: 'Sourire' },
      { value: 'grand', label: 'Rire' },
      { value: 'neutre', label: 'Neutre' },
      { value: 'malicieux', label: 'Malicieux' },
    ],
  },
  {
    id: 'beard',
    label: 'Barbe',
    kind: 'item',
    options: [
      { value: 'aucune', label: 'Aucune' },
      { value: 'courte', label: 'De 3 jours' },
      { value: 'moustache', label: 'Moustache' },
      { value: 'pleine', label: 'Barbe' },
    ],
  },
  {
    id: 'glasses',
    label: 'Lunettes',
    kind: 'item',
    options: [
      { value: 'aucunes', label: 'Aucunes' },
      { value: 'rondes', label: 'Rondes' },
      { value: 'carrees', label: 'Carrées' },
      { value: 'soleil', label: 'Soleil', level: 4 },
    ],
  },
  {
    id: 'top',
    label: 'Tenue',
    kind: 'item',
    options: [
      { value: 'tshirt', label: 'T-shirt' },
      { value: 'sweat', label: 'Sweat' },
      { value: 'debardeur', label: 'Débardeur' },
      { value: 'chemise', label: 'Chemise' },
      { value: 'maillot', label: 'Maillot', level: 3 },
    ],
  },
  { id: 'topColor', label: 'Couleur tenue', kind: 'color', options: colors(TOP_COLORS, ['Violet', 'Orange', 'Bleu', 'Rose', 'Vert', 'Jaune', 'Noir', 'Blanc', 'Gris']) },
  {
    id: 'hat',
    label: 'Accessoire',
    kind: 'item',
    options: [
      { value: 'aucun', label: 'Aucun' },
      { value: 'casquette', label: 'Casquette' },
      { value: 'bonnet', label: 'Bonnet' },
      { value: 'foulard', label: 'Foulard' },
      { value: 'bandeau', label: 'Bandeau', level: 3 },
      { value: 'casque', label: 'Casque audio', level: 5 },
      { value: 'couronne', label: 'Couronne', level: 10 },
    ],
  },
  { id: 'bg', label: 'Fond', kind: 'color', options: colors(BG_COLORS, ['Lavande', 'Pêche', 'Menthe', 'Ciel', 'Citron', 'Rose', 'Nuit', 'Or'], { 6: 6, 7: 9 }) },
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
  skin: 2,
  hair: 'boucles',
  hairColor: 0,
  eyes: 'points',
  brows: 'normaux',
  mouth: 'sourire',
  beard: 'aucune',
  glasses: 'aucunes',
  top: 'tshirt',
  topColor: 0,
  hat: 'aucun',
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
    const opts = CATEGORIES.find((c) => c.id === id)!.options.filter((o) => !isLocked(o, level));
    return opts[Math.floor(r() * opts.length)].value;
  };
  const cfg = { ...DEFAULT_AVATAR };
  for (const c of CATEGORIES) (cfg as Record<string, unknown>)[c.id] = pick(c.id);
  // On garde des tirages naturels : peu de barbes, de lunettes de soleil et d'accessoires.
  if (r() < 0.6) cfg.beard = 'aucune';
  if (r() < 0.6) cfg.glasses = 'aucunes';
  if (r() < 0.6) cfg.hat = 'aucun';
  if (cfg.bg === 6 && r() < 0.7) cfg.bg = 0;
  return cfg;
}

/** Un objet verrouillé (après une baisse de niveau, ou un avatar ancien) est remplacé par la valeur par défaut. */
export function sanitize(cfg: Partial<AvatarConfig> | undefined, level: number): AvatarConfig {
  const out = { ...DEFAULT_AVATAR, ...(cfg ?? {}) };
  for (const c of CATEGORIES) {
    const v = out[c.id];
    const opt = c.options.find((o) => o.value === v);
    if (!opt || isLocked(opt, level)) (out as Record<string, unknown>)[c.id] = DEFAULT_AVATAR[c.id];
  }
  return out;
}

/* ------------------------------------------------------------------------------------- dessin */

export type Shape =
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number; op?: number; fr?: 'evenodd' }
  | { t: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number; op?: number; fr?: 'evenodd' }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill?: string; stroke?: string; sw?: number; op?: number; fr?: 'evenodd' }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill?: string; stroke?: string; sw?: number; op?: number; fr?: 'evenodd' };

// Style aplat : uniquement des formes pleines, sans trait.
const P = (d: string, fill: string, op?: number): Shape => ({ t: 'path', d, fill, ...(op === undefined ? {} : { op }) });
const C = (cx: number, cy: number, r: number, fill: string, op?: number): Shape => ({ t: 'circle', cx, cy, r, fill, ...(op === undefined ? {} : { op }) });
const E = (cx: number, cy: number, rx: number, ry: number, fill: string): Shape => ({ t: 'ellipse', cx, cy, rx, ry, fill });
const R = (x: number, y: number, w: number, h: number, rx: number, fill: string, op?: number): Shape => ({ t: 'rect', x, y, w, h, rx, fill, ...(op === undefined ? {} : { op }) });

/** Encre des traits du visage (yeux, sourcils) : bleu nuit plutôt que noir pur. */
const DARK = '#12233A';
const MOUTH = '#8B1538';
const TEETH = '#FFFFFF';
const TONGUE = '#FF6B8A';

/** Couleur un peu plus sombre (cou, ombres des vêtements). */
function shade(hex: string, k = 0.82) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Contour de rectangle arrondi (sous-chemin), pour les montures évidées. */
function rr(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y} L ${x + w - r} ${y} Q ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} Q ${x} ${y + h} ${x} ${y + h - r} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
}
/** Anneau (monture ronde) : cercle évidé. */
function ring(cx: number, cy: number, r: number, w: number, fill: string): Shape {
  const ri = r - w;
  return { t: 'path', fill, fr: 'evenodd', d: `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z M${cx - ri} ${cy} a${ri} ${ri} 0 1 1 ${2 * ri} 0 a${ri} ${ri} 0 1 1 ${-2 * ri} 0 Z` };
}

// Tête : rectangle très arrondi, large, posé un peu au-dessus du centre.
const HEAD = { x: 60, y: 44, w: 80, h: 98, r: 30 };
const EY = 94;
const LX = 83;
const RX = 117;

function hairBack(cfg: AvatarConfig, hc: string): Shape[] {
  if (cfg.hat === 'foulard') {
    const c = TOP_COLORS[cfg.topColor] === '#F4F4F6' ? '#A99CFF' : shade(TOP_COLORS[cfg.topColor], 0.88);
    return [P('M46 112 C 42 56 70 30 100 30 C 130 30 158 56 154 112 L 160 180 L 40 180 Z', c)];
  }
  switch (cfg.hair) {
    case 'long':
      return [P('M52 100 C 46 56 72 34 100 34 C 128 34 154 56 148 100 L 154 162 C 140 172 126 168 120 160 L 80 160 C 74 168 60 172 46 162 Z', hc)];
    case 'afro':
      return [[100, 62, 48], [60, 84, 30], [140, 84, 30], [62, 114, 22], [138, 114, 22]].map(([x, y, r]) => C(x, y, r, hc));
    case 'chignon':
      return [C(100, 30, 19, hc)];
    case 'tresses':
      return [0, 1].flatMap((side) => {
        const x = side ? 144 : 56;
        return [C(x, 112, 14, hc), C(x, 136, 12, hc), C(x, 156, 10, hc)];
      });
    case 'queue':
      return [P('M128 60 C 166 62 172 110 156 146 C 150 124 142 104 132 92 Z', hc)];
    default:
      return [];
  }
}

function hairFront(cfg: AvatarConfig, hc: string): Shape[] {
  if (cfg.hat === 'foulard') return [];
  const cap = (d: string) => P(d, hc);
  switch (cfg.hair) {
    case 'boucles':
      // Boucles en rangée de petites bulles, comme une illustration plate
      return [
        cap('M58 96 L 58 74 C 58 54 76 40 100 40 C 124 40 142 54 142 74 L 142 96 C 138 80 130 70 120 66 C 108 70 92 70 80 66 C 70 70 62 80 58 96 Z'),
        ...[[66, 58], [80, 46], [96, 40], [112, 41], [127, 48], [138, 60], [72, 70], [128, 70]].map(([x, y]) => C(x, y, 12, hc)),
      ];
    case 'court':
      return [cap('M58 96 C 56 60 76 42 100 42 C 124 42 144 60 142 96 C 138 78 128 68 116 64 C 104 68 92 68 82 64 C 72 68 62 78 58 96 Z')];
    case 'meche':
      return [
        cap('M58 96 C 54 58 78 40 104 42 C 128 44 146 60 142 94 C 136 76 120 66 98 68 C 80 70 66 80 58 96 Z'),
        cap('M70 64 C 86 38 128 34 146 62 C 128 54 104 56 84 72 Z'),
      ];
    case 'rase':
      return [P('M62 84 C 62 58 80 46 100 46 C 120 46 138 58 138 84 C 128 70 116 64 100 64 C 84 64 72 70 62 84 Z', hc, 0.5)];
    case 'long':
      return [cap('M58 98 C 56 62 76 42 100 42 C 124 42 144 60 142 96 C 134 70 116 58 92 60 C 80 66 66 78 58 98 Z')];
    case 'afro':
      return [];
    case 'chignon':
    case 'tresses':
    case 'queue':
      return [
        cap('M58 96 C 56 60 78 42 100 42 C 122 42 144 60 142 96 C 136 76 120 64 100 64 C 80 64 64 76 58 96 Z'),
        R(98.5, 44, 3, 18, 1.5, shade(hc, 0.75)),
      ];
    default:
      return [];
  }
}

function body(cfg: AvatarConfig, skin: string): Shape[] {
  const c = TOP_COLORS[cfg.topColor];
  const dark = shade(c, 0.84);
  const torso = 'M42 214 L 42 180 C 42 160 58 148 78 148 L 122 148 C 142 148 158 160 158 180 L 158 214 Z';
  const neck = R(84, 116, 32, 46, 8, shade(skin, 0.86));
  const crew = [P('M80 148 C 84 166 116 166 120 148 Z', dark), P('M86 148 C 90 159 110 159 114 148 Z', shade(skin, 0.86))];
  switch (cfg.top) {
    case 'debardeur':
      return [neck, P(torso, skin), P('M62 214 L 62 172 C 62 160 70 152 80 150 C 86 164 114 164 120 150 C 130 152 138 160 138 172 L 138 214 Z', c)];
    case 'sweat':
      return [neck, P(torso, c), P('M68 150 C 72 136 128 136 132 150 C 122 166 78 166 68 150 Z', dark), R(89, 162, 4, 26, 2, '#FFFFFF'), R(107, 162, 4, 26, 2, '#FFFFFF')];
    case 'chemise':
      return [neck, P(torso, c), R(98, 168, 4, 46, 2, dark), C(100, 182, 2.6, '#FFFFFF'), C(100, 198, 2.6, '#FFFFFF'), P('M80 148 L 100 168 L 90 178 L 76 156 Z', '#FFFFFF'), P('M120 148 L 100 168 L 110 178 L 124 156 Z', '#FFFFFF')];
    case 'maillot':
      return [neck, P(torso, c), R(42, 174, 116, 9, 0, dark), R(42, 192, 116, 9, 0, dark), ...crew];
    default:
      return [neck, P(torso, c), ...crew];
  }
}

function eyes(cfg: AvatarConfig): Shape[] {
  const happy = (x: number) => P(`M${x - 7} ${EY + 3} C ${x - 5} ${EY - 7} ${x + 5} ${EY - 7} ${x + 7} ${EY + 3} C ${x + 3} ${EY - 1} ${x - 3} ${EY - 1} ${x - 7} ${EY + 3} Z`, DARK);
  const calm = (x: number) => P(`M${x - 7} ${EY - 1} C ${x - 5} ${EY + 8} ${x + 5} ${EY + 8} ${x + 7} ${EY - 1} C ${x + 3} ${EY + 3} ${x - 3} ${EY + 3} ${x - 7} ${EY - 1} Z`, DARK);
  const dot = (x: number) => E(x, EY, 4.6, 6.2, DARK);
  switch (cfg.eyes) {
    case 'grands':
      return [E(LX, EY, 6.2, 7.8, DARK), E(RX, EY, 6.2, 7.8, DARK), C(LX + 2, EY - 3, 2.2, '#FFFFFF'), C(RX + 2, EY - 3, 2.2, '#FFFFFF')];
    case 'sourire':
      return [happy(LX), happy(RX)];
    case 'calmes':
      return [calm(LX), calm(RX)];
    case 'clin':
      return [dot(LX), happy(RX)];
    default:
      return [dot(LX), dot(RX)];
  }
}

function brows(cfg: AvatarConfig, hc: string): Shape[] {
  const by = EY - 15;
  const col = hc === '#C3CCD6' ? '#8A96A6' : hc === '#F7CB2E' ? '#C99A12' : hc === HAIR_COLORS[0] ? DARK : shade(hc, 0.8);
  switch (cfg.brows) {
    case 'epais':
      return [R(LX - 9, by - 1, 18, 6.5, 3.25, col), R(RX - 9, by - 1, 18, 6.5, 3.25, col)];
    case 'determines':
      return [P(`M${LX - 9} ${by - 3} L ${LX + 8} ${by + 1} L ${LX + 8} ${by + 6} L ${LX - 9} ${by + 2} Z`, col), P(`M${RX + 9} ${by - 3} L ${RX - 8} ${by + 1} L ${RX - 8} ${by + 6} L ${RX + 9} ${by + 2} Z`, col)];
    case 'aucun':
      return [];
    default:
      return [R(LX - 8, by, 16, 4.2, 2.1, col), R(RX - 8, by, 16, 4.2, 2.1, col)];
  }
}

function beard(cfg: AvatarConfig, hc: string): Shape[] {
  const full = 'M60 102 C 60 144 80 158 100 158 C 120 158 140 144 140 102 C 136 122 122 132 100 132 C 78 132 64 122 60 102 Z';
  const stache = 'M84 116 C 90 108 98 110 100 113 C 102 110 110 108 116 116 C 109 117 104 115 100 114 C 96 115 91 117 84 116 Z';
  switch (cfg.beard) {
    case 'courte':
      return [P(full, hc, 0.35)];
    case 'pleine':
      return [P(full, hc), P(stache, shade(hc, 0.85))];
    case 'moustache':
      return [P(stache, hc)];
    default:
      return [];
  }
}

/** Haut de la bouche (sous la moustache quand il y en a une). */
const mouthTop = (cfg: AvatarConfig) => (cfg.beard === 'moustache' || cfg.beard === 'pleine' ? 119 : 115);

/** Bouche ouverte en D : dents en haut, langue en bas. `w` = demi-largeur, `d` = profondeur. */
function openMouth(my: number, w: number, d: number): Shape[] {
  return [
    P(`M${100 - w} ${my} L ${100 + w} ${my} C ${100 + w} ${my + d * 0.72} ${100 + w * 0.45} ${my + d} 100 ${my + d} C ${100 - w * 0.45} ${my + d} ${100 - w} ${my + d * 0.72} ${100 - w} ${my} Z`, MOUTH),
    P(`M${100 - w + 3} ${my} L ${100 + w - 3} ${my} L ${100 + w - 4} ${my + 6} C ${100 + w * 0.4} ${my + 8.5} ${100 - w * 0.4} ${my + 8.5} ${100 - w + 4} ${my + 6} Z`, TEETH),
    P(`M${100 - w * 0.55} ${my + d * 0.78} C ${100 - w * 0.35} ${my + d * 0.55} ${100 + w * 0.35} ${my + d * 0.55} ${100 + w * 0.55} ${my + d * 0.78} C ${100 + w * 0.3} ${my + d * 0.96} ${100 - w * 0.3} ${my + d * 0.96} ${100 - w * 0.55} ${my + d * 0.78} Z`, TONGUE),
  ];
}

function mouth(cfg: AvatarConfig): Shape[] {
  const my = mouthTop(cfg);
  switch (cfg.mouth) {
    case 'grand':
      return openMouth(my - 1, 20, 29);
    case 'neutre':
      return [R(90, my + 6, 20, 5, 2.5, MOUTH)];
    case 'malicieux':
      return [P(`M87 ${my + 5} C 96 ${my + 13} 108 ${my + 11} 115 ${my} C 113 ${my + 10} 100 ${my + 18} 87 ${my + 5} Z`, MOUTH)];
    default:
      return openMouth(my, 16, 22);
  }
}

/** Grand rire (animations) : même bouche que « Rire ». */
export function laughMouth(cfg: AvatarConfig): Shape[] {
  return openMouth(mouthTop(cfg) - 1, 20, 29);
}

function glasses(cfg: AvatarConfig): Shape[] {
  const tint = (x: number, y: number, w: number, h: number, r: number): Shape => R(x, y, w, h, r, '#FFFFFF', 0.22);
  switch (cfg.glasses) {
    case 'rondes': {
      const f = '#14A39A';
      return [tint(LX - 10, EY - 10, 20, 20, 10), tint(RX - 10, EY - 10, 20, 20, 10), ring(LX, EY, 14, 4.5, f), ring(RX, EY, 14, 4.5, f), R(96, EY - 3, 8, 4.5, 2, f), R(56, EY - 4, 13, 4.5, 2, f), R(131, EY - 4, 13, 4.5, 2, f)];
    }
    case 'carrees': {
      const f = '#FF7A1A';
      const frame = (x: number): Shape => ({ t: 'path', fill: f, fr: 'evenodd', d: rr(x, EY - 12, 30, 24, 7) + ' ' + rr(x + 4.5, EY - 7.5, 21, 15, 4) });
      return [tint(LX - 11, EY - 8, 22, 16, 4), tint(RX - 11, EY - 8, 22, 16, 4), frame(LX - 15), frame(RX - 15), R(97, EY - 4, 6, 4.5, 2, f), R(56, EY - 6, 12, 4.5, 2, f), R(132, EY - 6, 12, 4.5, 2, f)];
    }
    case 'soleil': {
      const f = '#24324A';
      const lens = (x: number) => P(`M${x - 15} ${EY - 10} L ${x + 15} ${EY - 10} C ${x + 15} ${EY + 6} ${x + 9} ${EY + 12} ${x} ${EY + 12} C ${x - 9} ${EY + 12} ${x - 15} ${EY + 6} ${x - 15} ${EY - 10} Z`, f);
      const shine = (x: number) => P(`M${x - 11} ${EY - 7} L ${x + 1} ${EY - 7} L ${x - 9} ${EY + 4} C ${x - 11} ${EY + 1} ${x - 11} ${EY - 3} ${x - 11} ${EY - 7} Z`, '#FFFFFF', 0.35);
      return [lens(LX), lens(RX), shine(LX), shine(RX), R(97, EY - 9, 6, 5, 2, f), R(56, EY - 9, 13, 5, 2, f), R(131, EY - 9, 13, 5, 2, f)];
    }
    default:
      return [];
  }
}

function hat(cfg: AvatarConfig): Shape[] {
  const c = TOP_COLORS[cfg.topColor];
  const accent = cfg.topColor === 0 ? '#FF6A2B' : '#7C39D6';
  switch (cfg.hat) {
    case 'casquette':
      return [P('M58 78 C 58 48 78 36 100 36 C 122 36 142 48 142 78 Z', accent), R(56, 72, 112, 12, 6, shade(accent)), C(100, 38, 4, shade(accent))];
    case 'bonnet':
      return [P('M58 78 C 58 46 78 30 100 30 C 122 30 142 46 142 78 Z', accent), R(54, 64, 92, 20, 8, shade(accent)), C(100, 28, 11, '#FFFFFF')];
    case 'bandeau':
      return [P('M59 70 C 76 60 124 60 141 70 L 142 82 C 124 72 76 72 58 82 Z', accent), P('M138 74 C 150 74 156 88 150 98 C 148 90 144 84 138 82 Z', shade(accent))];
    case 'casque':
      return [P('M52 98 C 48 48 74 28 100 28 C 126 28 152 48 148 98 L 140 98 C 142 56 122 38 100 38 C 78 38 58 56 60 98 Z', '#24324A'), R(46, 84, 18, 30, 8, accent), R(136, 84, 18, 30, 8, accent)];
    case 'foulard':
      return [
        P('M58 106 C 58 66 76 46 100 46 C 124 46 142 66 142 106 C 140 76 124 60 100 60 C 76 60 60 76 58 106 Z', c === '#F4F4F6' ? '#B8AEFF' : c),
        P('M58 110 C 60 140 80 151 100 151 C 120 151 140 140 142 110 L 152 152 C 138 176 62 176 48 152 Z', c === '#F4F4F6' ? '#B8AEFF' : c),
      ];
    case 'couronne':
      return [P('M66 58 L 70 30 L 86 46 L 100 26 L 114 46 L 130 30 L 134 58 Z', '#F5B82E'), R(66, 52, 68, 8, 3, '#E09A12'), C(100, 26, 4.5, '#FF45A8'), C(70, 30, 4, '#2F7BF5'), C(130, 30, 4, '#2F7BF5')];
    default:
      return [];
  }
}

/** Calques de l'avatar (pour l'animer : tête, yeux, bouche, cheveux et corps séparés). */
export function avatarLayers(cfg: AvatarConfig) {
  const skin = SKINS[cfg.skin] ?? SKINS[2];
  const hc = HAIR_COLORS[cfg.hairColor] ?? HAIR_COLORS[0];
  const covered = cfg.hat === 'foulard';
  return {
    bg: BG_COLORS[cfg.bg] ?? BG_COLORS[0],
    hairBack: hairBack(cfg, hc),
    body: body(cfg, skin),
    ears: covered ? [] : [C(HEAD.x, 100, 10, skin), C(HEAD.x + HEAD.w, 100, 10, skin)],
    head: [R(HEAD.x, HEAD.y, HEAD.w, HEAD.h, HEAD.r, skin)],
    eyes: eyes(cfg),
    brows: brows(cfg, hc),
    nose: [E(100, 107, 4.5, 3.6, shade(skin, 0.86))],
    beard: beard(cfg, hc),
    mouth: mouth(cfg),
    hairFront: cfg.hat === 'casquette' || cfg.hat === 'bonnet' ? [] : hairFront(cfg, hc),
    glasses: glasses(cfg),
    hat: hat(cfg),
  };
}

/** Toutes les formes de l'avatar, dans l'ordre de dessin (fond non compris). */
export function avatarShapes(cfg: AvatarConfig): Shape[] {
  const l = avatarLayers(cfg);
  return [...l.hairBack, ...l.body, ...l.ears, ...l.head, ...l.eyes, ...l.brows, ...l.nose, ...l.beard, ...l.mouth, ...l.hairFront, ...l.glasses, ...l.hat];
}

/** Version SVG texte (aperçus, tests). */
export function avatarSvg(cfg: AvatarConfig, size = 200): string {
  const a = (s: Shape) =>
    `${s.fill ? ` fill="${s.fill}"` : ' fill="none"'}${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.sw ?? 4}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.op !== undefined ? ` opacity="${s.op}"` : ''}${s.fr ? ` fill-rule="${s.fr}"` : ''}`;
  const el = (s: Shape) =>
    s.t === 'path'
      ? `<path d="${s.d}"${a(s)}/>`
      : s.t === 'circle'
        ? `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}"${a(s)}/>`
        : s.t === 'ellipse'
          ? `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}"${a(s)}/>`
          : `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.rx ?? 0}"${a(s)}/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200"><clipPath id="c"><circle cx="100" cy="100" r="100"/></clipPath><g clip-path="url(#c)"><rect width="200" height="200" fill="${BG_COLORS[cfg.bg] ?? BG_COLORS[0]}"/>${avatarShapes(cfg).map(el).join('')}</g></svg>`;
}
