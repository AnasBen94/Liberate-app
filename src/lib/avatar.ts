/**
 * Avatars personnalisables (façon Duolingo), dans le style des illustrations de l'appli :
 * aplats de couleur et trait encre épais. Fonctions pures : la config donne une liste de formes SVG,
 * dessinées ensuite par le composant <Avatar />. Certains objets se débloquent avec le niveau.
 */

export const INK = '#1E1F22';
const SW = 4.5;

export const SKINS = ['#FFE3CC', '#F7CBA4', '#E4A97A', '#C4844F', '#8E5A35', '#5B3923'];
export const HAIR_COLORS = ['#1E1F22', '#3A2A20', '#6B4426', '#E3BC63', '#BF5A2B', '#B9B9C2', '#7C39D6', '#3D7BFF', '#E83F8A'];
export const TOP_COLORS = ['#7C39D6', '#FF5A3C', '#3D7BFF', '#E83F8A', '#1F9D57', '#F2B544', '#2A2B30', '#F4F4F6', '#8C8C96'];
export const BG_COLORS = ['#E9DCFF', '#FFE1D2', '#D6F2E6', '#DCE8FF', '#FFF1C2', '#FFDDEB', '#2A2B30', '#F2C14E'];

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
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number; op?: number }
  | { t: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number; op?: number }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill?: string; stroke?: string; sw?: number; op?: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill?: string; stroke?: string; sw?: number; op?: number };

const P = (d: string, fill = 'none', stroke: string | undefined = INK, sw = SW): Shape => ({ t: 'path', d, fill, stroke, sw });
const C = (cx: number, cy: number, r: number, fill: string, stroke: string | undefined = INK, sw = SW): Shape => ({ t: 'circle', cx, cy, r, fill, stroke, sw });

/** Nuage de cercles avec un seul contour extérieur (cheveux bouclés, afro, chignon). */
function cloud(circles: [number, number, number][], fill: string): Shape[] {
  return [...circles.map(([x, y, r]) => C(x, y, r + SW / 2, INK, undefined)), ...circles.map(([x, y, r]) => C(x, y, r - SW / 2, fill, undefined))];
}

const HEAD = { cx: 100, cy: 94, rx: 39, ry: 45 };

function hairBack(cfg: AvatarConfig, hc: string): Shape[] {
  if (cfg.hat === 'foulard') return [P('M50 112 C 44 60 70 38 100 38 C 130 38 156 60 150 112 C 154 140 146 160 140 172 L 60 172 C 54 160 46 140 50 112 Z', TOP_COLORS[cfg.topColor] === '#F4F4F6' ? '#E9DCFF' : shade(TOP_COLORS[cfg.topColor]))];
  switch (cfg.hair) {
    case 'long':
      return [P('M54 96 C 48 56 74 40 100 40 C 126 40 152 56 146 96 L 152 158 C 140 166 128 164 122 156 L 78 156 C 72 164 60 166 48 158 Z', hc)];
    case 'afro':
      return cloud(
        [
          [100, 66, 46],
          [62, 84, 28],
          [138, 84, 28],
          [66, 112, 20],
          [134, 112, 20],
        ],
        hc,
      );
    case 'chignon':
      return cloud([[100, 38, 17]], hc);
    case 'tresses':
      return [0, 1].flatMap((side) => {
        const x = side ? 141 : 59;
        return [118, 132, 146, 160].flatMap((y) => [{ t: 'ellipse', cx: x, cy: y, rx: 9, ry: 8, fill: hc, stroke: INK, sw: 3.5 } as Shape]);
      });
    case 'queue':
      return [P('M128 62 C 160 66 166 104 154 134 C 150 120 142 104 134 92 Z', hc)];
    default:
      return [];
  }
}

function hairFront(cfg: AvatarConfig, hc: string): Shape[] {
  if (cfg.hat === 'foulard') return [];
  switch (cfg.hair) {
    case 'boucles':
      return cloud(
        [
          [64, 82, 14],
          [70, 62, 17],
          [86, 49, 18],
          [106, 45, 18],
          [126, 52, 17],
          [138, 68, 15],
          [140, 86, 10],
          [100, 60, 14],
          [80, 64, 12],
          [120, 64, 12],
        ],
        hc,
      );
    case 'court':
      return [P('M60 96 C 54 58 78 44 102 44 C 126 44 148 58 140 96 C 136 80 126 70 102 68 C 84 68 66 76 60 96 Z', hc)];
    case 'meche':
      return [P('M60 98 C 52 56 82 40 108 44 C 132 46 150 64 140 96 C 134 76 118 64 96 70 C 108 60 96 56 82 70 C 72 78 64 86 60 98 Z', hc)];
    case 'rase':
      return [{ t: 'path', d: 'M62 86 C 62 60 80 50 100 50 C 120 50 138 60 138 86 C 128 72 116 66 100 66 C 84 66 72 72 62 86 Z', fill: hc, op: 0.55 }];
    case 'long':
      return [P('M58 100 C 56 58 80 44 100 44 C 120 44 144 58 142 100 C 134 76 120 62 102 60 C 106 72 92 80 76 80 C 66 84 60 92 58 100 Z', hc)];
    case 'afro':
      return [];
    case 'chignon':
    case 'tresses':
    case 'queue':
      return [P('M60 94 C 56 60 78 46 100 46 C 122 46 144 60 140 94 C 134 76 120 66 100 66 C 80 66 66 76 60 94 Z', hc), P('M100 48 L 100 66', 'none', INK, 3)];
    default:
      return [];
  }
}

/** Couleur un peu plus sombre (ombres des vêtements, foulard). */
function shade(hex: string, k = 0.82) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function body(cfg: AvatarConfig, skin: string): Shape[] {
  const c = TOP_COLORS[cfg.topColor];
  const line = cfg.topColor === 6 ? '#55565C' : INK;
  const torso = 'M28 206 C 30 168 58 150 100 150 C 142 150 170 168 172 206 Z';
  const neck: Shape = P('M86 124 L 86 152 C 92 158 108 158 114 152 L 114 124', skin);
  const out: Shape[] = [neck];
  switch (cfg.top) {
    case 'debardeur':
      out.push(P(torso, skin));
      out.push(P('M66 206 C 66 182 70 162 76 154 C 84 166 116 166 124 154 C 130 162 134 182 134 206 Z', c));
      break;
    case 'sweat':
      out.push(P(torso, c));
      out.push(P('M70 156 C 74 140 126 140 130 156 C 120 170 80 170 70 156 Z', shade(c)));
      out.push(P('M92 166 L 90 188 M108 166 L 110 188', 'none', line, 3.5));
      break;
    case 'chemise':
      out.push(P(torso, c));
      out.push(P('M100 168 L 100 206', 'none', line, 3));
      out.push(P('M84 150 L 100 168 L 90 176 Z', '#FFFFFF'), P('M116 150 L 100 168 L 110 176 Z', '#FFFFFF'));
      break;
    case 'maillot':
      out.push(P(torso, c));
      out.push({ t: 'path', d: 'M64 206 L 70 160 L 82 154 L 80 206 Z M136 206 L 130 160 L 118 154 L 120 206 Z', fill: '#FFFFFF', op: 0.85 });
      out.push(P('M86 152 C 92 162 108 162 114 152', 'none', line, 3.5));
      break;
    default:
      out.push(P(torso, c));
      out.push(P('M84 152 C 90 164 110 164 116 152', 'none', line, 3.5));
  }
  return out;
}

function face(cfg: AvatarConfig, hc: string): Shape[] {
  const out: Shape[] = [];
  const ey = 94;
  const lx = 84;
  const rx = 116;
  // Yeux
  switch (cfg.eyes) {
    case 'grands':
      out.push(C(lx, ey, 7, '#FFFFFF', INK, 3), C(rx, ey, 7, '#FFFFFF', INK, 3), C(lx + 1, ey + 1, 3.6, INK, undefined), C(rx + 1, ey + 1, 3.6, INK, undefined));
      break;
    case 'sourire':
      out.push(P(`M${lx - 6} ${ey + 2} C ${lx - 4} ${ey - 5} ${lx + 4} ${ey - 5} ${lx + 6} ${ey + 2}`, 'none', INK, 3.8), P(`M${rx - 6} ${ey + 2} C ${rx - 4} ${ey - 5} ${rx + 4} ${ey - 5} ${rx + 6} ${ey + 2}`, 'none', INK, 3.8));
      break;
    case 'calmes':
      out.push(P(`M${lx - 6} ${ey} C ${lx - 4} ${ey + 5} ${lx + 4} ${ey + 5} ${lx + 6} ${ey}`, 'none', INK, 3.8), P(`M${rx - 6} ${ey} C ${rx - 4} ${ey + 5} ${rx + 4} ${ey + 5} ${rx + 6} ${ey}`, 'none', INK, 3.8));
      break;
    case 'clin':
      out.push({ t: 'ellipse', cx: lx, cy: ey, rx: 3.6, ry: 5, fill: INK }, P(`M${rx - 6} ${ey + 1} C ${rx - 4} ${ey - 4} ${rx + 4} ${ey - 4} ${rx + 6} ${ey + 1}`, 'none', INK, 3.8));
      break;
    default:
      out.push({ t: 'ellipse', cx: lx, cy: ey, rx: 3.6, ry: 5, fill: INK }, { t: 'ellipse', cx: rx, cy: ey, rx: 3.6, ry: 5, fill: INK });
  }
  // Sourcils
  const by = ey - 13;
  switch (cfg.brows) {
    case 'epais':
      out.push(P(`M${lx - 9} ${by + 2} C ${lx - 4} ${by - 4} ${lx + 4} ${by - 4} ${lx + 8} ${by}`, 'none', hc === '#B9B9C2' ? '#7D7D86' : hc === '#E3BC63' ? '#9C7A33' : INK, 6), P(`M${rx - 8} ${by} C ${rx - 4} ${by - 4} ${rx + 4} ${by - 4} ${rx + 9} ${by + 2}`, 'none', hc === '#B9B9C2' ? '#7D7D86' : hc === '#E3BC63' ? '#9C7A33' : INK, 6));
      break;
    case 'determines':
      out.push(P(`M${lx - 9} ${by - 3} L ${lx + 7} ${by + 3}`, 'none', INK, 4.5), P(`M${rx - 7} ${by + 3} L ${rx + 9} ${by - 3}`, 'none', INK, 4.5));
      break;
    case 'aucun':
      break;
    default:
      out.push(P(`M${lx - 8} ${by + 1} C ${lx - 4} ${by - 3} ${lx + 3} ${by - 3} ${lx + 7} ${by}`, 'none', INK, 3.5), P(`M${rx - 7} ${by} C ${rx - 3} ${by - 3} ${rx + 4} ${by - 3} ${rx + 8} ${by + 1}`, 'none', INK, 3.5));
  }
  // Nez (même dessin que les illustrations)
  out.push(P('M100 99 C 97 105 96 110 101 111', 'none', INK, 3.5));
  // Joues
  out.push({ t: 'ellipse', cx: 74, cy: 112, rx: 7, ry: 4, fill: '#FF8FA3', op: 0.28 }, { t: 'ellipse', cx: 126, cy: 112, rx: 7, ry: 4, fill: '#FF8FA3', op: 0.28 });
  // Barbe (sous la bouche)
  const beardColor = hc;
  if (cfg.beard === 'courte') out.push({ t: 'path', d: 'M64 108 C 66 132 82 140 100 140 C 118 140 134 132 136 108 C 128 124 116 128 100 128 C 84 128 72 124 64 108 Z', fill: beardColor, op: 0.38 });
  if (cfg.beard === 'pleine') out.push(P('M62 104 C 62 134 80 144 100 144 C 120 144 138 134 138 104 C 130 120 118 124 110 120 C 104 116 96 116 90 120 C 82 124 70 120 62 104 Z', beardColor, INK, 3.5));
  if (cfg.beard === 'moustache' || cfg.beard === 'pleine') out.push(P('M86 118 C 90 112 98 113 100 116 C 102 113 110 112 114 118 C 108 119 104 118 100 117 C 96 118 92 119 86 118 Z', beardColor, INK, 3));
  // Bouche
  const my = cfg.beard === 'moustache' || cfg.beard === 'pleine' ? 125 : 121;
  switch (cfg.mouth) {
    case 'grand':
      out.push(P(`M88 ${my - 2} C 90 ${my + 12} 110 ${my + 12} 112 ${my - 2} Z`, '#B8323F', INK, 3.5), P(`M94 ${my + 6} C 98 ${my + 3} 104 ${my + 3} 107 ${my + 6}`, 'none', '#FF8FA3', 3));
      break;
    case 'neutre':
      out.push(P(`M92 ${my + 2} L 108 ${my + 2}`, 'none', INK, 3.5));
      break;
    case 'malicieux':
      out.push(P(`M90 ${my + 2} C 98 ${my + 6} 106 ${my + 4} 112 ${my - 3}`, 'none', INK, 3.5));
      break;
    default:
      out.push(P(`M89 ${my} C 94 ${my + 8} 106 ${my + 8} 111 ${my}`, 'none', INK, 3.5));
  }
  return out;
}

function glasses(cfg: AvatarConfig): Shape[] {
  const ey = 94;
  switch (cfg.glasses) {
    case 'rondes':
      return [C(84, ey, 12, 'rgba(255,255,255,0.25)', INK, 3.5), C(116, ey, 12, 'rgba(255,255,255,0.25)', INK, 3.5), P(`M96 ${ey} C 98 ${ey - 3} 102 ${ey - 3} 104 ${ey}`, 'none', INK, 3), P(`M72 ${ey - 2} L 62 ${ey - 5} M128 ${ey - 2} L 138 ${ey - 5}`, 'none', INK, 3)];
    case 'carrees':
      return [
        { t: 'rect', x: 70, y: ey - 10, w: 26, h: 19, rx: 5, fill: 'rgba(255,255,255,0.25)', stroke: INK, sw: 3.5 },
        { t: 'rect', x: 104, y: ey - 10, w: 26, h: 19, rx: 5, fill: 'rgba(255,255,255,0.25)', stroke: INK, sw: 3.5 },
        P(`M96 ${ey - 2} L 104 ${ey - 2}`, 'none', INK, 3),
        P(`M70 ${ey - 4} L 62 ${ey - 6} M130 ${ey - 4} L 138 ${ey - 6}`, 'none', INK, 3),
      ];
    case 'soleil':
      return [
        P(`M68 ${ey - 9} L 97 ${ey - 9} C 97 ${ey + 6} 92 ${ey + 11} 82 ${ey + 11} C 72 ${ey + 11} 68 ${ey + 4} 68 ${ey - 9} Z`, '#2A2B30', INK, 3.5),
        P(`M103 ${ey - 9} L 132 ${ey - 9} C 132 ${ey + 4} 128 ${ey + 11} 118 ${ey + 11} C 108 ${ey + 11} 103 ${ey + 6} 103 ${ey - 9} Z`, '#2A2B30', INK, 3.5),
        P(`M97 ${ey - 7} L 103 ${ey - 7} M68 ${ey - 8} L 62 ${ey - 8} M132 ${ey - 8} L 138 ${ey - 8}`, 'none', INK, 3),
        P(`M74 ${ey - 5} L 80 ${ey - 5} M109 ${ey - 5} L 115 ${ey - 5}`, 'none', 'rgba(255,255,255,0.5)', 3),
      ];
    default:
      return [];
  }
}

function hat(cfg: AvatarConfig): Shape[] {
  const c = TOP_COLORS[cfg.topColor];
  const accent = cfg.topColor === 0 ? '#FF5A3C' : '#7C39D6';
  switch (cfg.hat) {
    case 'casquette':
      return [P('M58 80 C 58 50 78 38 100 38 C 122 38 142 50 142 80 Z', accent), P('M58 80 L 150 80 C 162 80 170 84 170 88 L 60 88 C 56 88 56 82 58 80 Z', shade(accent)), C(100, 40, 4, INK, undefined)];
    case 'bonnet':
      return [P('M58 84 C 56 50 76 36 100 36 C 124 36 144 50 142 84 Z', accent), { t: 'rect', x: 54, y: 72, w: 92, h: 16, rx: 7, fill: shade(accent), stroke: INK, sw: SW }, ...cloud([[100, 32, 9]], '#FFFFFF')];
    case 'bandeau':
      return [P('M60 72 C 76 62 124 62 140 72 L 141 84 C 124 74 76 74 59 84 Z', accent), P('M138 78 C 146 82 150 92 146 100', 'none', INK, 3.5)];
    case 'casque':
      return [P('M56 96 C 52 50 76 34 100 34 C 124 34 148 50 144 96', 'none', '#2A2B30', 8), { t: 'rect', x: 46, y: 86, w: 18, h: 28, rx: 8, fill: accent, stroke: INK, sw: 3.5 }, { t: 'rect', x: 136, y: 86, w: 18, h: 28, rx: 8, fill: accent, stroke: INK, sw: 3.5 }];
    case 'foulard':
      return [P('M56 100 C 54 62 74 46 100 46 C 126 46 146 62 144 100 C 140 82 126 72 100 72 C 74 72 60 82 56 100 Z', c === '#F4F4F6' ? '#E9DCFF' : c)];
    case 'couronne':
      return [P('M66 58 L 70 30 L 86 46 L 100 26 L 114 46 L 130 30 L 134 58 Z', '#F2C14E'), C(100, 26, 4, '#E83F8A', INK, 2.5), C(70, 30, 3.5, '#3D7BFF', INK, 2.5), C(130, 30, 3.5, '#3D7BFF', INK, 2.5)];
    default:
      return [];
  }
}

/** Toutes les formes de l'avatar, dans l'ordre de dessin (fond non compris). */
export function avatarShapes(cfg: AvatarConfig): Shape[] {
  const skin = SKINS[cfg.skin] ?? SKINS[2];
  const hc = HAIR_COLORS[cfg.hairColor] ?? HAIR_COLORS[0];
  const hatHidesHair = cfg.hat === 'foulard';
  return [
    ...hairBack(cfg, hc),
    ...body(cfg, skin),
    // oreilles (cachées par le foulard)
    ...(hatHidesHair ? [] : [C(HEAD.cx - HEAD.rx + 1, 100, 9, skin), C(HEAD.cx + HEAD.rx - 1, 100, 9, skin)]),
    { t: 'ellipse', cx: HEAD.cx, cy: HEAD.cy, rx: HEAD.rx, ry: HEAD.ry, fill: skin, stroke: INK, sw: SW },
    ...face(cfg, hc),
    ...(cfg.hat === 'casquette' || cfg.hat === 'bonnet' ? [] : hairFront(cfg, hc)),
    ...glasses(cfg),
    ...hat(cfg),
  ];
}

/** Version SVG texte (aperçus, tests). */
export function avatarSvg(cfg: AvatarConfig, size = 200): string {
  const a = (s: Shape) => `${s.fill ? ` fill="${s.fill}"` : ' fill="none"'}${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.sw ?? SW}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.op !== undefined ? ` opacity="${s.op}"` : ''}`;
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
