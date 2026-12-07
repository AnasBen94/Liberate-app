/**
 * Sorties « IRL » : trouver quoi faire près de chez soi et le faire avec ses amis.
 * Socle : événements d'exemple générés autour d'aujourd'hui. La source réelle (agendas ouverts,
 * billetteries partenaires, événements créés par les utilisateurs) se branche dans `getEvents`
 * sans changer les écrans.
 */
import { fmtTime } from './profile';
import { localDay } from './progression';

export type EventCategory = 'sport' | 'culture' | 'food' | 'soiree' | 'nature' | 'atelier';

export const CATEGORIES: Record<EventCategory, { label: string; color: string }> = {
  sport: { label: 'Sport', color: '#FF5A3C' },
  culture: { label: 'Culture', color: '#3D7BFF' },
  food: { label: 'Food', color: '#D99A00' },
  soiree: { label: 'Soirée', color: '#7C39D6' },
  nature: { label: 'Nature', color: '#1F9D57' },
  atelier: { label: 'Atelier', color: '#E83F8A' },
};

export interface IrlEvent {
  id: string;
  title: string;
  category: EventCategory;
  venue: string;
  area: string;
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
}

/** Amis d'exemple, en attendant la synchronisation des vrais contacts (avec accord). */
export const FRIENDS = ['Karim', 'Sofia', 'Inès', 'Yanis', 'Léa'];

const TEMPLATES: Omit<IrlEvent, 'id' | 'day'>[] = [
  { title: 'Footing collectif de 5 km', category: 'sport', venue: 'Parc départemental', area: 'à 10 min', start: 9 * 60, priceEur: 0, friendsInterested: ['Karim'], blurb: 'Allure tranquille, tous niveaux, café offert à l’arrivée.' },
  { title: 'Expo photo en accès libre', category: 'culture', venue: 'Médiathèque', area: 'à 8 min', start: 14 * 60, priceEur: 0, friendsInterested: ['Sofia', 'Léa'], blurb: 'Portraits de quartier, une heure de visite.' },
  { title: 'Atelier pâtes fraîches', category: 'atelier', venue: 'Cuisine partagée', area: 'à 15 min', start: 18 * 60 + 30, priceEur: 25, friendsInterested: ['Inès'], blurb: 'On repart avec ses pâtes. Places limitées à 12.' },
  { title: 'Blind test au bar', category: 'soiree', venue: 'Bar de quartier', area: 'à 12 min', start: 20 * 60, priceEur: 0, friendsInterested: ['Karim', 'Yanis', 'Sofia'], blurb: 'Équipes de 2 à 6, inscription sur place.' },
  { title: 'Marché de producteurs', category: 'food', venue: 'Place du marché', area: 'à 6 min', start: 10 * 60, priceEur: 0, friendsInterested: [], blurb: 'Fruits, fromages, pain au levain.' },
  { title: 'Balade nature en forêt', category: 'nature', venue: 'Entrée de la forêt', area: 'à 25 min', start: 10 * 60 + 30, priceEur: 0, friendsInterested: ['Léa'], blurb: '8 km, retour en début d’après-midi.' },
  { title: 'Séance de foot à 5', category: 'sport', venue: 'Five du quartier', area: 'à 14 min', start: 19 * 60 + 30, priceEur: 9, friendsInterested: ['Yanis', 'Karim'], blurb: 'Il manque deux joueurs.' },
  { title: 'Soirée stand-up', category: 'soiree', venue: 'Petite salle', area: 'à 18 min', start: 21 * 60, priceEur: 12, friendsInterested: ['Inès', 'Sofia'], blurb: 'Plateau de jeunes humoristes.' },
  { title: 'Atelier céramique découverte', category: 'atelier', venue: 'Atelier d’artisan', area: 'à 20 min', start: 15 * 60, priceEur: 35, friendsInterested: [], blurb: 'Deux heures pour tourner sa première tasse.' },
  { title: 'Cinéma en plein air', category: 'culture', venue: 'Parvis de la mairie', area: 'à 9 min', start: 21 * 60 + 30, priceEur: 0, friendsInterested: ['Léa', 'Karim'], blurb: 'Apporte un plaid.' },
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
      out.push({ ...t, id: `${day}-${k}`, day });
    }
  }
  return out.sort((a, b) => (a.day === b.day ? a.start - b.start : a.day < b.day ? -1 : 1));
}

export async function getEvents(): Promise<IrlEvent[]> {
  return sampleEvents();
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

export const priceLabel = (e: IrlEvent) => (e.priceEur === 0 ? 'Gratuit' : `${e.priceEur} €`);
export const whenLabel = (time: number) => fmtTime(time);

export function dayLabel(day: string, today = localDay()) {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const t = new Date();
  const tomorrow = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1);
  if (day === today) return "Aujourd'hui";
  if (day === localDay(tomorrow)) return 'Demain';
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
}

export const friendsLabel = (names: string[]) => {
  if (!names.length) return '';
  if (names.length === 1) return `${names[0]} est intéressé·e`;
  return `${names[0]} et ${names.length - 1} ami${names.length > 2 ? 's' : ''} intéressés`;
};

export const IRL_XP = 60;

/** Le check-in « J'y suis » ouvre 30 minutes avant l'heure prévue. */
export function irlCheckInOpen(time: number, now = new Date()) {
  return now.getHours() * 60 + now.getMinutes() >= time - 30;
}
