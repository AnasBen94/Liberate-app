/**
 * Créneaux de séance : Liberate lit l'agenda, évite les rendez-vous
 * et étale les séances sur la semaine (jamais deux jours de suite si on peut l'éviter).
 * Fonctions pures : testées sans téléphone.
 */

/** Un moment occupé dans l'agenda (millisecondes). */
export interface Busy {
  start: number;
  end: number;
}

export interface SlotOptions {
  now: Date;
  /** Séances à placer. */
  count: number;
  /** Durée d'une séance, en minutes. */
  durationMin?: number;
  /** Rendez-vous de l'agenda. */
  busy?: Busy[];
  /** Jours couverts, à partir d'aujourd'hui. */
  days?: number;
  /** Marge avant et après chaque rendez-vous, en minutes. */
  bufferMin?: number;
  /** Séances déjà prévues (débuts en ms) : leurs jours sont déjà pris. */
  taken?: number[];
}

// Heures essayées, dans l'ordre de préférence (minutes depuis minuit).
const WEEKDAY = [18 * 60, 19 * 60, 7 * 60, 12 * 60 + 30, 20 * 60];
const WEEKEND = [10 * 60, 11 * 60, 17 * 60, 9 * 60 + 30];

const MIN = 60_000;
const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const atMinutes = (day: Date, m: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60);

/** Le créneau [start, start + durée] ne touche aucun rendez-vous (marge comprise). */
export function isFree(start: number, durationMin: number, busy: Busy[], bufferMin = 30) {
  const end = start + durationMin * MIN;
  const pad = bufferMin * MIN;
  return busy.every((b) => end + pad <= b.start || start - pad >= b.end);
}

/** Premier créneau libre d'un jour, ou null. */
export function freeSlotOn(day: Date, o: Required<Pick<SlotOptions, 'now' | 'durationMin' | 'busy' | 'bufferMin'>>) {
  const wd = day.getDay();
  const hours = wd === 0 || wd === 6 ? WEEKEND : WEEKDAY;
  // Pas de séance dans moins d'une heure : le temps de se préparer.
  const earliest = o.now.getTime() + 60 * MIN;
  for (const m of hours) {
    const s = atMinutes(day, m);
    if (s.getTime() >= earliest && isFree(s.getTime(), o.durationMin, o.busy, o.bufferMin)) return s;
  }
  return null;
}

/**
 * Propose `count` débuts de séance sur les `days` prochains jours.
 * Les jours visés sont répartis régulièrement ; à défaut, on prend le jour libre le plus proche.
 */
export function suggestSlots(opts: SlotOptions): Date[] {
  const o = { durationMin: 60, busy: [], days: 7, bufferMin: 30, taken: [], ...opts };
  const today = startOfDay(o.now);
  const dayIndex = (t: number) => Math.round((startOfDay(new Date(t)).getTime() - today.getTime()) / DAY);
  const chosen = new Set(o.taken.map(dayIndex).filter((i) => i >= 0 && i < o.days));
  const want = Math.max(0, Math.min(o.count, o.days) - chosen.size);
  if (want === 0) return [];

  const free = Array.from({ length: o.days }, (_, i) => freeSlotOn(new Date(today.getTime() + i * DAY + 12 * 3600_000), o));
  // Ce découpage garde le jour même pour la première séance quand il reste un créneau.
  const step = o.days / Math.max(1, o.count);
  const out: Date[] = [];
  const adjacent = (i: number) => chosen.has(i - 1) || chosen.has(i + 1);

  for (let k = 0; out.length < want && k < o.count; k++) {
    const target = Math.min(o.days - 1, Math.round(k * step));
    const order = [target];
    for (let d = 1; d < o.days; d++) order.push(target + d, target - d);
    const pick = (strict: boolean) => order.find((i) => i >= 0 && i < o.days && !chosen.has(i) && free[i] && (!strict || !adjacent(i)));
    const i = pick(true) ?? pick(false);
    if (i === undefined) break;
    chosen.add(i);
    out.push(free[i]!);
  }
  return out.sort((a, b) => a.getTime() - b.getTime());
}
