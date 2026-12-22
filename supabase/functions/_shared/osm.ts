/**
 * Lieux réels autour de soi, tirés d'OpenStreetMap (gratuit, mondial, mis à jour par la communauté).
 * Fichier pur, sans dépendance : il est copié tel quel dans supabase/functions/_shared/osm.ts
 * (un test vérifie que les deux copies restent identiques).
 */

export type PlaceKind = 'food' | 'sport' | 'fitness' | 'piscine' | 'parc' | 'culture';
/** Sport précis d'un terrain de la catégorie « Sport ». */
export type PitchSport = 'foot' | 'basket' | 'tennis' | 'volley' | 'hand' | 'multi';

export interface Place {
  id: string; // « n123 », « w456 » : type et identifiant OpenStreetMap
  kind: PlaceKind;
  name: string;
  lat: number;
  lng: number;
  address?: string;
  hours?: string;
  website?: string;
  detail?: string; // cuisine, surface du terrain…
  sport?: PitchSport; // pour les terrains
}

/** [ouest, sud, est, nord], en degrés. */
export type Bbox = [number, number, number, number];

export const PLACE_KINDS: Record<PlaceKind, { label: string; unnamed: string; color: string; selectors: string[] }> = {
  food: { label: 'Restos', unnamed: 'Restaurant', color: '#CF5FD2', selectors: ['nwr["amenity"~"^(restaurant|fast_food|cafe)$"]["name"]'] },
  sport: { label: 'Sport', unnamed: 'Terrain', color: '#A65BEB', selectors: ['nwr["leisure"="pitch"]["sport"~"(^|;)(soccer|futsal|basketball|tennis|padel|volleyball|beachvolleyball|handball|multi)(;|$)"]'] },
  fitness: { label: 'Salles & street workout', unnamed: 'Street workout', color: '#7C39D6', selectors: ['nwr["leisure"~"^(fitness_centre|fitness_station)$"]', 'nwr["sport"="climbing"]["leisure"~"^(sports_centre|fitness_centre)$"]'] },
  piscine: { label: 'Piscines', unnamed: 'Piscine', color: '#9470F5', selectors: ['nwr["leisure"~"^(sports_centre|swimming_pool|water_park)$"]["sport"~"swimming"]["access"!~"private"]', 'nwr["leisure"="water_park"]'] },
  parc: { label: 'Parcs', unnamed: 'Parc', color: '#B07AE0', selectors: ['nwr["leisure"="park"]["name"]'] },
  culture: { label: 'Culture', unnamed: 'Lieu culturel', color: '#E0559F', selectors: ['nwr["amenity"~"^(cinema|theatre|arts_centre)$"]', 'nwr["tourism"~"^(museum|gallery)$"]'] },
};

export const KIND_ORDER = Object.keys(PLACE_KINDS) as PlaceKind[];

/** Nombre maximum de lieux renvoyés par catégorie et par zone. */
export const PER_KIND_LIMIT = 150;
/** Taille de la grille de cache : une zone demandée est élargie aux cases de 0,02° qui la couvrent. */
export const GRID = 0.02;
/** Plus grande zone acceptée (environ 20 km de côté) : au-delà, il faut zoomer. */
export const MAX_SPAN = 0.2;

const round = (x: number) => Math.round(x * 1e6) / 1e6;

/** Élargit la zone à la grille (pour partager le cache entre utilisateurs) et la borne en taille. */
export function snapBbox([w, s, e, n]: Bbox): Bbox {
  const cx = (w + e) / 2;
  const cy = (s + n) / 2;
  const hw = Math.min(e - w, MAX_SPAN) / 2;
  const hh = Math.min(n - s, MAX_SPAN) / 2;
  const clampLat = (y: number) => Math.max(-85, Math.min(85, y));
  return [
    round(Math.floor((cx - hw) / GRID) * GRID),
    round(clampLat(Math.floor((cy - hh) / GRID) * GRID)),
    round(Math.ceil((cx + hw) / GRID) * GRID),
    round(clampLat(Math.ceil((cy + hh) / GRID) * GRID)),
  ];
}

export function isValidBbox(b: unknown): b is Bbox {
  return (
    Array.isArray(b) &&
    b.length === 4 &&
    b.every((x) => typeof x === 'number' && Number.isFinite(x)) &&
    b[0] >= -180 && b[2] <= 180 && b[1] >= -90 && b[3] <= 90 && b[0] < b[2] && b[1] < b[3]
  );
}

export const bboxKey = (b: Bbox) => b.map((x) => x.toFixed(2)).join(',');

/** Requête Overpass : une sortie par catégorie, chacune plafonnée, pour qu'aucune n'en écrase une autre. */
export function buildOverpassQuery(bbox: Bbox): string {
  const [w, s, e, n] = bbox;
  const area = `(${s},${w},${n},${e})`;
  const parts = KIND_ORDER.map((k) => `(${PLACE_KINDS[k].selectors.map((sel) => `${sel}${area};`).join('')});out center tags ${PER_KIND_LIMIT};`);
  return `[out:json][timeout:25];${parts.join('')}`;
}

type Tags = Record<string, string>;
interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Tags;
}

const PITCH: [RegExp, PitchSport, string][] = [
  [/(^|;)(soccer|futsal)(;|$)/, 'foot', 'Terrain de foot'],
  [/(^|;)basketball(;|$)/, 'basket', 'Terrain de basket'],
  [/(^|;)(tennis|padel)(;|$)/, 'tennis', 'Court de tennis'],
  [/(^|;)(volleyball|beachvolleyball)(;|$)/, 'volley', 'Terrain de volley'],
  [/(^|;)handball(;|$)/, 'hand', 'Terrain de hand'],
  [/(^|;)multi(;|$)/, 'multi', 'City stade'],
];

/** Sport principal d'un terrain (« table_soccer », le baby-foot, n'en est pas un). */
export function pitchSport(sport: string): PitchSport | null {
  return PITCH.find(([re]) => re.test(sport))?.[1] ?? null;
}

/** Nom affiché d'un terrain sans nom. */
export function pitchName(s?: PitchSport): string {
  return PITCH.find(([, k]) => k === s)?.[2] ?? 'Terrain';
}

/** Retrouve la catégorie d'un élément à partir de ses étiquettes OpenStreetMap. */
export function kindOf(t: Tags): PlaceKind | null {
  const sport = t.sport ?? '';
  if (/^(restaurant|fast_food|cafe)$/.test(t.amenity ?? '')) return t.name ? 'food' : null;
  if (/swimming/.test(sport) || t.leisure === 'water_park' || t.leisure === 'swimming_pool') return 'piscine';
  if (t.leisure === 'pitch' && pitchSport(sport)) return 'sport';
  if (t.leisure === 'fitness_centre' || t.leisure === 'fitness_station' || sport === 'climbing') return 'fitness';
  if (/^(cinema|theatre|arts_centre)$/.test(t.amenity ?? '') || /^(museum|gallery)$/.test(t.tourism ?? '')) return 'culture';
  if (t.leisure === 'park') return t.name ? 'parc' : null;
  return null;
}

const DETAIL: Record<string, string> = {
  artificial_turf: 'gazon synthétique', grass: 'pelouse', asphalt: 'bitume', concrete: 'béton', clay: 'terre battue', tartan: 'synthétique',
  fitness_station: 'en plein air, gratuit', climbing: 'escalade', cinema: 'cinéma', theatre: 'théâtre', museum: 'musée', gallery: 'galerie', arts_centre: 'centre culturel',
  fast_food: 'rapide', cafe: 'café',
};

function detailOf(kind: PlaceKind, t: Tags): string | undefined {
  const bits: string[] = [];
  if (kind === 'food') {
    if (t.amenity !== 'restaurant') bits.push(DETAIL[t.amenity!]);
    if (t.cuisine) bits.push(t.cuisine.split(';').slice(0, 2).join(', ').replace(/_/g, ' '));
  } else if (kind === 'sport') {
    if (t.surface) bits.push(DETAIL[t.surface] ?? t.surface.replace(/_/g, ' '));
    if (t.lit === 'yes') bits.push('éclairé');
    if (t.access === 'private' || t.access === 'customers') bits.push('accès réservé');
  } else if (kind === 'fitness') {
    bits.push(DETAIL[t.leisure === 'fitness_station' ? 'fitness_station' : t.sport === 'climbing' ? 'climbing' : ''] ?? '');
  } else if (kind === 'culture') {
    bits.push(DETAIL[t.amenity ?? t.tourism ?? ''] ?? '');
  }
  const out = bits.filter(Boolean).join(' · ');
  return out || undefined;
}

function addressOf(t: Tags): string | undefined {
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const city = t['addr:city'];
  const out = [street, city].filter(Boolean).join(', ');
  return out || undefined;
}

function safeUrl(u?: string): string | undefined {
  if (!u) return undefined;
  const url = /^https?:\/\//i.test(u) ? u : `https://${u}`;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url) ? url.slice(0, 300) : undefined;
}

/** Transforme la réponse Overpass en lieux, sans doublon, en gardant les champs utiles. */
export function parseOverpass(data: unknown): Place[] {
  const elements = (data as { elements?: OsmElement[] })?.elements ?? [];
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    const t = el.tags ?? {};
    if (lat == null || lng == null) continue;
    const kind = kindOf(t);
    if (!kind) continue;
    const id = `${el.type[0]}${el.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const sport = kind === 'sport' ? pitchSport(t.sport ?? '') ?? undefined : undefined;
    out.push({
      id,
      kind,
      ...(sport ? { sport } : {}),
      name: (t.name ?? (kind === 'sport' ? pitchName(sport) : PLACE_KINDS[kind].unnamed)).slice(0, 80),
      lat: round(lat),
      lng: round(lng),
      address: addressOf(t),
      hours: t.opening_hours?.slice(0, 120),
      website: safeUrl(t.website ?? t['contact:website']),
      detail: detailOf(kind, t),
    });
  }
  return out;
}

/** Distance à vol d'oiseau en mètres. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371e3;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function distanceLabel(m: number) {
  if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(m < 9500 ? 1 : 0).replace('.', ',')} km`;
}
