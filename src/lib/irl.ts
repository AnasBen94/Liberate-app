/**
 * Sorties « IRL » : trouver quoi faire près de chez soi et le faire avec ses amis.
 * Socle : événements d'exemple générés autour d'aujourd'hui. La source réelle (agendas ouverts,
 * billetteries partenaires, événements créés par les utilisateurs) se branche dans `getEvents`
 * sans changer les écrans.
 */
import { fmtTime } from './profile';
import { localDay } from './progression';
import { tr, locale } from '@/i18n/tr';

import type { PortraitId } from './portraits';

export type EventCategory = 'sport' | 'culture' | 'food' | 'soiree' | 'nature' | 'atelier';

export const CATEGORIES: Record<EventCategory, { label: string; color: string }> = {
  sport: { label: tr('Sport'), color: '#A65BEB' },
  culture: { label: tr('Culture'), color: '#9470F5' },
  food: { label: tr('Food'), color: '#CF5FD2' },
  soiree: { label: tr('Soirée'), color: '#8B62EE' },
  nature: { label: tr('Nature'), color: '#B07AE0' },
  atelier: { label: tr('Atelier'), color: '#E83F8A' },
};

export interface IrlEvent {
  id: string;
  title: string;
  category: EventCategory;
  /** Texte court de l'affiche (« 5 KM », « BLIND TEST »). Sinon, tiré du titre. */
  tag?: string;
  venue: string;
  venueId: string;
  area: string;
  /** Position du lieu par rapport à toi, en km (x vers l'est, y vers le nord). Sert à la carte. */
  pos: { x: number; y: number };
  day: string; // AAAA-MM-JJ local
  start: number; // minutes depuis minuit
  priceEur: number; // 0 = gratuit
  friendsInterested: string[];
  blurb: string;
}

export interface Plan {
  id: string;
  title: string;
  venue: string;
  day: string;
  time: number;
  friends: string[];
  eventId?: string;
  checkedIn: boolean;
  /** Rendez-vous sans téléphone : on les range en arrivant. */
  noPhone?: boolean;
}

/** Idées de rendez-vous sans téléphone : gratuites ou presque, partout, sans réservation. */
export const NO_PHONE_IDEAS = [
  { id: 'marche', title: tr('Marche et papote'), venue: tr('Un parc du quartier') },
  { id: 'jeux', title: tr('Soirée jeux de société'), venue: tr('Chez moi') },
  { id: 'cuisine', title: tr('On cuisine ensemble'), venue: tr('Chez moi') },
  { id: 'course', title: tr('Petit footing, tous niveaux'), venue: tr('Un parc du quartier') },
  { id: 'cafe', title: tr('Café sans écran'), venue: tr('Un café du quartier') },
] as const;

/** Amis d'exemple, en attendant la synchronisation des vrais contacts (avec accord). */
/** Visages des amis d'exemple (les mêmes que dans l'onglet Amis). */
export const FRIEND_FACE: Record<string, PortraitId> = { Karim: 'p03', [tr('Sofia')]: 'p04', [tr('Inès')]: 'p08', [tr('Yanis')]: 'p07', [tr('Léa')]: 'p06' };
export const FRIENDS = ['Karim', tr('Sofia'), tr('Inès'), tr('Yanis'), tr('Léa')];

const TEMPLATES: Omit<IrlEvent, 'id' | 'day' | 'venueId'>[] = [
  { title: tr('Footing collectif de 5 km'), tag: '5 KM', pos: { x: -0.95, y: 1.2 }, category: 'sport', venue: tr('Parc départemental'), area: tr('à 10 min'), start: 9 * 60, priceEur: 0, friendsInterested: ['Karim'], blurb: tr('Allure tranquille, tous niveaux, café offert à l’arrivée.') },
  { title: tr('Expo photo en accès libre'), tag: 'EXPO PHOTO', pos: { x: 0.05, y: 1.3 }, category: 'culture', venue: tr('Médiathèque'), area: tr('à 8 min'), start: 14 * 60, priceEur: 0, friendsInterested: [tr('Sofia'), tr('Léa')], blurb: tr('Portraits de quartier, une heure de visite.') },
  { title: tr('Atelier pâtes fraîches'), tag: 'PÂTES FRAÎCHES', pos: { x: -0.5, y: -1.2 }, category: 'atelier', venue: tr('Cuisine partagée'), area: tr('à 15 min'), start: 18 * 60 + 30, priceEur: 25, friendsInterested: [tr('Inès')], blurb: tr('On repart avec ses pâtes. Places limitées à 12.') },
  { title: tr('Blind test au bar'), tag: 'BLIND TEST', pos: { x: 0.95, y: 1.15 }, category: 'soiree', venue: tr('Bar de quartier'), area: tr('à 12 min'), start: 20 * 60, priceEur: 0, friendsInterested: ['Karim', tr('Yanis'), tr('Sofia')], blurb: tr('Équipes de 2 à 6, inscription sur place.') },
  { title: tr('Marché de producteurs'), tag: 'MARCHÉ', pos: { x: -0.5, y: 0.45 }, category: 'food', venue: tr('Place du marché'), area: tr('à 6 min'), start: 10 * 60, priceEur: 0, friendsInterested: [], blurb: tr('Fruits, fromages, pain au levain.') },
  { title: tr('Balade nature en forêt'), tag: 'BALADE 8 KM', pos: { x: 0.6, y: -1.3 }, category: 'nature', venue: tr('Entrée de la forêt'), area: tr('à 25 min'), start: 10 * 60 + 30, priceEur: 0, friendsInterested: [tr('Léa')], blurb: tr('8 km, retour en début d’après-midi.') },
  { title: tr('Séance de foot à 5'), tag: 'FOOT À 5', pos: { x: 0.95, y: -0.4 }, category: 'sport', venue: tr('Five du quartier'), area: tr('à 14 min'), start: 19 * 60 + 30, priceEur: 9, friendsInterested: [tr('Yanis'), 'Karim'], blurb: tr('Il manque deux joueurs.') },
  { title: tr('Soirée stand-up'), tag: 'STAND-UP', pos: { x: 0.6, y: 0.35 }, category: 'soiree', venue: tr('Petite salle'), area: tr('à 18 min'), start: 21 * 60, priceEur: 12, friendsInterested: [tr('Inès'), tr('Sofia')], blurb: tr('Plateau de jeunes humoristes.') },
  { title: tr('Atelier céramique découverte'), tag: 'CÉRAMIQUE', pos: { x: -1.0, y: -0.35 }, category: 'atelier', venue: tr('Atelier d’artisan'), area: tr('à 20 min'), start: 15 * 60, priceEur: 35, friendsInterested: [], blurb: tr('Deux heures pour tourner sa première tasse.') },
  { title: tr('Cinéma en plein air'), tag: 'CINÉ', pos: { x: 0.05, y: -0.45 }, category: 'culture', venue: tr('Parvis de la mairie'), area: tr('à 9 min'), start: 21 * 60 + 30, priceEur: 0, friendsInterested: [tr('Léa'), 'Karim'], blurb: tr('Apporte un plaid.') },
];

/** 7 jours d'événements d'exemple, stables pour une date donnée. */
export function sampleEvents(from = new Date()): IrlEvent[] {
  const out: IrlEvent[] = [];
  for (let d = 0; d < 7; d++) {
    const date = new Date(from);
    date.setDate(from.getDate() + d);
    const day = localDay(date);
    for (let k = 0; k < 4; k++) {
      const t = TEMPLATES[(d * 3 + k) % TEMPLATES.length];
      out.push({ ...t, id: `${day}-${k}`, day, venueId: slugify(t.venue) });
    }
  }
  return out.sort((a, b) => (a.day === b.day ? a.start - b.start : a.day < b.day ? -1 : 1));
}

export async function getEvents(): Promise<IrlEvent[]> {
  return sampleEvents();
}

/** Identifiant stable d'un lieu, tiré de son nom : « Bar de quartier » → « bar-de-quartier ». */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export interface Venue {
  id: string;
  name: string;
  area: string;
  pos: { x: number; y: number };
  /** Catégorie la plus fréquente de ses événements. */
  category: EventCategory;
  /** Ses événements à venir, du plus proche au plus lointain. */
  events: IrlEvent[];
}

/** Regroupe les événements par lieu (un repère par lieu sur la carte, une page par lieu). */
export function venuesFrom(events: IrlEvent[], from = localDay()): Venue[] {
  const map = new Map<string, Venue>();
  for (const e of events) {
    if (e.day < from) continue;
    const v = map.get(e.venueId) ?? { id: e.venueId, name: e.venue, area: e.area, pos: e.pos, category: e.category, events: [] };
    v.events.push(e);
    map.set(e.venueId, v);
  }
  for (const v of map.values()) {
    v.events.sort((a, b) => (a.day === b.day ? a.start - b.start : a.day < b.day ? -1 : 1));
    const count: Partial<Record<EventCategory, number>> = {};
    for (const e of v.events) count[e.category] = (count[e.category] ?? 0) + 1;
    v.category = (Object.entries(count) as [EventCategory, number][]).sort((a, b) => b[1] - a[1])[0][0];
  }
  return [...map.values()];
}

const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'au', 'aux', 'en', 'et', 'a', 'un', 'une']);

/** Texte de l'affiche : le `tag` de l'événement, sinon les deux premiers mots utiles du titre. */
export function posterLabel(e: { title: string; tag?: string }) {
  if (e.tag) return e.tag;
  const words = e.title.split(/\s+/).filter((w) => w && !STOP.has(w.toLowerCase().replace(/^[ld]['’]/, '')));
  return words.slice(0, 2).join(' ').toUpperCase();
}

/**
 * Recommandations : d'abord ce qui t'intéresse, puis ce qui intéresse tes amis, puis le plus proche dans le temps.
 * Les événements déjà dans tes plans sont retirés.
 */
export function recommend(events: IrlEvent[], interested: string[], planned: string[], from = localDay()) {
  const score = (e: IrlEvent) => (interested.includes(e.id) ? 0 : e.friendsInterested.length ? 1 : 2);
  return events
    .filter((e) => e.day >= from && !planned.includes(e.id))
    .sort((a, b) => score(a) - score(b) || (a.day === b.day ? a.start - b.start : a.day < b.day ? -1 : 1));
}

/** Ce qui plaît à tes amis : le plus d'amis intéressés d'abord. */
export function popularWithFriends(events: IrlEvent[], from = localDay()) {
  return events
    .filter((e) => e.day >= from && e.friendsInterested.length > 0)
    .sort((a, b) => b.friendsInterested.length - a.friendsInterested.length || (a.day === b.day ? a.start - b.start : a.day < b.day ? -1 : 1));
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Recherche en langage courant : « gratuit ce soir », « sport demain », « atelier avec Inès ».
 * Mots-clés reconnus : gratuit, ce soir, matin, aprem/après-midi, une catégorie, un ami.
 * Le reste est cherché dans le titre, le lieu et la description.
 */
export function searchEvents(events: IrlEvent[], query: string): IrlEvent[] {
  let q = ` ${norm(query.trim())} `;
  if (!q.trim()) return events;
  let list = events;
  const take = (re: RegExp) => {
    const hit = re.test(q);
    if (hit) q = q.replace(re, ' ');
    return hit;
  };
  if (take(/\bgratuite?s?\b/)) list = list.filter((e) => e.priceEur === 0);
  if (take(/\bce soir\b|\bsoir\b/)) list = list.filter((e) => e.start >= 18 * 60);
  if (take(/\bmatin\b/)) list = list.filter((e) => e.start < 12 * 60);
  if (take(/\baprem\b|\bapres[- ]midi\b/)) list = list.filter((e) => e.start >= 12 * 60 && e.start < 18 * 60);
  for (const [key, c] of Object.entries(CATEGORIES)) {
    if (take(new RegExp(`\\b${norm(c.label)}s?\\b`))) list = list.filter((e) => e.category === key);
  }
  for (const f of FRIENDS) {
    if (take(new RegExp(`\\b${norm(f)}\\b`))) list = list.filter((e) => e.friendsInterested.includes(f));
  }
  const words = q
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['avec', 'pour', 'des', 'les', 'une', 'aujourd', 'demain', 'hui'].includes(w));
  if (words.length) list = list.filter((e) => words.every((w) => norm(`${e.title} ${e.venue} ${e.blurb}`).includes(w)));
  return list;
}

export const priceLabel = (e: IrlEvent) => (e.priceEur === 0 ? tr('Gratuit') : `${e.priceEur} €`);
export const whenLabel = (time: number) => fmtTime(time);

/** Date complète pour un message envoyé : « demain » serait faux si l'ami ne le lit que le lendemain. */
export function fullDay(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(y, m - 1, d));
}

export function dayLabel(day: string, today = localDay()) {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const t = new Date();
  const tomorrow = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1);
  if (day === today) return tr('Aujourd\'hui');
  if (day === localDay(tomorrow)) return tr('Demain');
  return date.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric' });
}

export const friendsLabel = (names: string[]) => {
  if (!names.length) return '';
  if (names.length === 1) return tr('{0} est intéressé·e', names[0]);
  return tr('{0} et {1} ami{2} intéressés', names[0], names.length - 1, names.length > 2 ? 's' : '');
};

export const IRL_XP = 60;

/** Le check-in « J'y suis » ouvre 30 minutes avant l'heure prévue. */
export function irlCheckInOpen(time: number, now = new Date()) {
  return now.getHours() * 60 + now.getMinutes() >= time - 30;
}
