/**
 * Organisateur : ce que l'IA a lu (programme de muscu, emploi du temps) devient des données
 * propres, puis un planning de la semaine qui cale les séances dans les créneaux libres.
 * Tout est déterministe et testé ; l'IA ne fait que lire le document.
 */
import { fmtTime } from './profile';
import { tr } from '@/i18n/tr';

export const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface Exercise {
  name: string;
  sets: number | null;
  reps: string | null;
  restSec: number | null;
}
export interface Session {
  name: string;
  day: Weekday | null;
  exercises: Exercise[];
}
export interface Program {
  title: string;
  sessions: Session[];
  importedAt: string;
  demo?: boolean;
}
export interface Block {
  day: Weekday;
  start: number; // minutes depuis minuit
  end: number;
  label: string;
}
export interface Timetable {
  title: string;
  blocks: Block[];
  importedAt: string;
  demo?: boolean;
}
export type DocKind = 'programme' | 'emploi-du-temps';
export type ImportResult = { kind: 'programme'; program: Program } | { kind: 'emploi-du-temps'; timetable: Timetable };

/* ---------- Normalisation de ce que renvoie l'IA ---------- */

const DAY_ALIASES: Record<string, Weekday> = {
  lundi: 'lundi', lun: 'lundi', monday: 'lundi', mon: 'lundi',
  mardi: 'mardi', mar: 'mardi', tuesday: 'mardi', tue: 'mardi',
  mercredi: 'mercredi', mer: 'mercredi', wednesday: 'mercredi', wed: 'mercredi',
  jeudi: 'jeudi', jeu: 'jeudi', thursday: 'jeudi', thu: 'jeudi',
  vendredi: 'vendredi', ven: 'vendredi', friday: 'vendredi', fri: 'vendredi',
  samedi: 'samedi', sam: 'samedi', saturday: 'samedi', sat: 'samedi',
  dimanche: 'dimanche', dim: 'dimanche', sunday: 'dimanche', sun: 'dimanche',
};

export function toWeekday(v: unknown): Weekday | null {
  if (typeof v !== 'string') return null;
  const k = v.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.$/, '');
  return DAY_ALIASES[k] ?? null;
}

/** « 8h30 », « 08:30 », « 8:30 », « 8h », « 14 h 15 » → minutes. */
export function toMinutes(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v >= 0 && v < 1440 ? Math.round(v) : null;
  if (typeof v !== 'string') return null;
  const m = v.trim().toLowerCase().match(/^(\d{1,2})\s*(?:h|:)\s*(\d{2})?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const mm = m[2] ? Number(m[2]) : 0;
  if (h > 23 || mm > 59) return null;
  return h * 60 + mm;
}

const str = (v: unknown, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v: unknown, lo: number, hi: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null;
};

export class ImportError extends Error {}

export function parseImport(raw: unknown, kind: DocKind, now = new Date()): ImportResult {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (typeof o.error === 'string') throw new ImportError("Je n'arrive pas à lire ce document. Essaie avec une photo plus nette, bien cadrée.");
  const importedAt = now.toISOString();

  if (kind === 'programme') {
    const sessions: Session[] = (Array.isArray(o.sessions) ? o.sessions : [])
      .slice(0, 14)
      .map((s, i) => {
        const r = (s ?? {}) as Record<string, unknown>;
        const exercises: Exercise[] = (Array.isArray(r.exercises) ? r.exercises : [])
          .slice(0, 20)
          .map((e) => {
            const x = (e ?? {}) as Record<string, unknown>;
            return {
              name: str(x.name),
              sets: int(x.sets, 1, 20),
              reps: str(x.reps, 20) || (typeof x.reps === 'number' ? String(x.reps) : null),
              restSec: int(x.restSec ?? x.rest, 0, 900),
            };
          })
          .filter((e) => e.name);
        return { name: str(r.name) || tr('Séance {0}', String.fromCharCode(65 + i)), day: toWeekday(r.day), exercises };
      })
      .filter((s) => s.exercises.length > 0);
    if (!sessions.length) throw new ImportError("Je n'ai trouvé aucune séance dans ce document. Vérifie que c'est bien un programme d'entraînement.");
    return { kind, program: { title: str(o.title) || tr('Mon programme'), sessions, importedAt } };
  }

  const blocks: Block[] = (Array.isArray(o.blocks) ? o.blocks : [])
    .slice(0, 80)
    .map((b) => {
      const r = (b ?? {}) as Record<string, unknown>;
      return { day: toWeekday(r.day), start: toMinutes(r.start), end: toMinutes(r.end), label: str(r.label) || tr('Occupé') };
    })
    .filter((b): b is Block => b.day !== null && b.start !== null && b.end !== null && b.end > b.start);
  if (!blocks.length) throw new ImportError("Je n'ai trouvé aucun créneau dans ce document. Vérifie que les jours et les heures sont visibles.");
  return { kind, timetable: { title: str(o.title) || tr('Mon emploi du temps'), blocks, importedAt } };
}

/* ---------- Créneaux libres et semaine ---------- */

export const weekdayOf = (d = new Date()): Weekday => WEEKDAYS[(d.getDay() + 6) % 7];
const isWeekend = (d: Weekday) => d === 'samedi' || d === 'dimanche';

export const BUFFER = 30; // trajet avant/après un cours
export const SESSION_MIN = 75; // séance + vestiaire

/**
 * Premier créneau libre d'au moins `duration` minutes : de préférence à 18 h en semaine
 * et à 10 h le week-end, sinon le plus proche après, sinon le dernier qui tient.
 */
export function freeSlot(blocks: Block[], day: Weekday, duration = SESSION_MIN, earliest = 7 * 60, latest = 22 * 60): number | null {
  const busy = blocks
    .filter((b) => b.day === day)
    .map((b) => [Math.max(earliest, b.start - BUFFER), Math.min(latest, b.end + BUFFER)] as const)
    .sort((a, b) => a[0] - b[0]);
  const gaps: [number, number][] = [];
  let cursor = earliest;
  for (const [s, e] of busy) {
    if (s > cursor) gaps.push([cursor, s]);
    cursor = Math.max(cursor, e);
  }
  if (cursor < latest) gaps.push([cursor, latest]);
  const fits = gaps.filter(([s, e]) => e - s >= duration);
  if (!fits.length) return null;
  const pref = isWeekend(day) ? 10 * 60 : 18 * 60;
  const round = (m: number) => Math.ceil(m / 15) * 15;
  const containing = fits.find(([s, e]) => round(Math.max(s, pref)) + duration <= e && Math.max(s, pref) < e);
  if (containing) return round(Math.max(containing[0], pref));
  const after = fits.find(([s]) => s >= pref);
  if (after) return round(after[0]);
  const last = fits[fits.length - 1];
  const start = round(Math.max(last[0], last[1] - duration - 15));
  return start + duration <= last[1] ? start : last[0];
}

export interface WeekDay {
  day: Weekday;
  blocks: Block[];
  busyMin: number;
  session: { name: string; at: number; exercises: Exercise[] } | null;
}

export function weekPlan(opts: { program?: Program | null; timetable?: Timetable | null; seances: number; latest?: number }): WeekDay[] {
  const blocks = opts.timetable?.blocks ?? [];
  const latest = opts.latest ?? 22 * 60;
  const week: WeekDay[] = WEEKDAYS.map((day) => {
    const bs = blocks.filter((b) => b.day === day).sort((a, b) => a.start - b.start);
    return { day, blocks: bs, busyMin: bs.reduce((a, b) => a + (b.end - b.start), 0), session: null };
  });
  const slot = (d: Weekday) => freeSlot(blocks, d, SESSION_MIN, 7 * 60, latest);

  const sessions = opts.program?.sessions ?? [];
  const fixed = sessions.filter((s) => s.day);
  for (const s of fixed) {
    const w = week.find((x) => x.day === s.day)!;
    const at = slot(w.day);
    if (!w.session && at !== null) w.session = { name: s.name, at, exercises: s.exercises };
  }

  // Séances sans jour imposé : on remplit jusqu'au nombre de séances visé, en alternant A, B, C…
  const flexible = sessions.filter((s) => !s.day);
  const target = Math.max(0, Math.min(7, opts.seances) - week.filter((w) => w.session).length);
  const queue: Session[] = [];
  const pool = flexible.length ? flexible : fixed.length ? [] : [{ name: 'Séance', day: null, exercises: [] }];
  for (let i = 0; pool.length && i < target; i++) queue.push(pool[i % pool.length]);

  const placed: WeekDay[] = [];
  for (const s of queue) {
    const chosen = week.filter((w) => w.session).map((w) => WEEKDAYS.indexOf(w.day));
    const candidates = week
      .filter((w) => !w.session && slot(w.day) !== null)
      .map((w) => {
        const i = WEEKDAYS.indexOf(w.day);
        const dist = chosen.length ? Math.min(...chosen.map((c) => Math.min(Math.abs(c - i), 7 - Math.abs(c - i)))) : 7;
        return { w, score: Math.min(dist, 2) * 1000 - w.busyMin - i };
      })
      .sort((a, b) => b.score - a.score);
    const pick = candidates[0];
    if (!pick) break;
    pick.w.session = { name: s.name, at: slot(pick.w.day)!, exercises: s.exercises };
    placed.push(pick.w);
  }
  // Les séances suivent l'ordre du programme dans la semaine (A avant B avant C).
  const ordered = [...placed].sort((x, y) => WEEKDAYS.indexOf(x.day) - WEEKDAYS.indexOf(y.day));
  ordered.forEach((w, i) => {
    const s = queue[i];
    w.session = { name: s.name, at: w.session!.at, exercises: s.exercises };
  });
  return week;
}

export function weekSummary(week: WeekDay[]) {
  return week
    .map((w) => {
      const cap = w.day.charAt(0).toUpperCase() + w.day.slice(1);
      const busy = w.blocks.length ? tr('{0}–{1} occupé', fmtTime(w.blocks[0].start), fmtTime(w.blocks[w.blocks.length - 1].end)) : 'libre';
      return `${cap} : ${busy}${w.session ? ` · ${w.session.name} à ${fmtTime(w.session.at)}` : ''}`;
    })
    .join('\n');
}

/* ---------- Exemples pour l'aperçu sans serveur IA ---------- */

export const SAMPLE_PROGRAM: Omit<Program, 'importedAt'> = {
  title: tr('Programme full body 3 jours'),
  demo: true,
  sessions: [
    { name: tr('Séance A · Poussée'), day: null, exercises: [
      { name: tr('Développé couché'), sets: 4, reps: '8', restSec: 120 },
      { name: tr('Développé militaire'), sets: 3, reps: '10', restSec: 90 },
      { name: tr('Dips'), sets: 3, reps: '10-12', restSec: 90 },
      { name: tr('Extensions triceps poulie'), sets: 3, reps: '12', restSec: 60 },
    ] },
    { name: tr('Séance B · Tirage'), day: null, exercises: [
      { name: tr('Tractions'), sets: 4, reps: '6-8', restSec: 120 },
      { name: tr('Rowing barre'), sets: 3, reps: '10', restSec: 90 },
      { name: tr('Tirage vertical'), sets: 3, reps: '12', restSec: 60 },
      { name: tr('Curl haltères'), sets: 3, reps: '12', restSec: 60 },
    ] },
    { name: tr('Séance C · Jambes'), day: null, exercises: [
      { name: tr('Squat'), sets: 4, reps: '8', restSec: 150 },
      { name: tr('Soulevé de terre roumain'), sets: 3, reps: '10', restSec: 120 },
      { name: tr('Fentes marchées'), sets: 3, reps: '12', restSec: 90 },
      { name: tr('Mollets debout'), sets: 4, reps: '15', restSec: 60 },
    ] },
  ],
};

export const SAMPLE_TIMETABLE: Omit<Timetable, 'importedAt'> = {
  title: tr('Emploi du temps (exemple)'),
  demo: true,
  blocks: [
    { day: 'lundi', start: 9 * 60, end: 12 * 60, label: tr('Statistiques') },
    { day: 'lundi', start: 13 * 60 + 30, end: 17 * 60, label: tr('Travail') },
    { day: 'mardi', start: 8 * 60, end: 16 * 60, label: tr('Travail') },
    { day: 'mercredi', start: 10 * 60, end: 12 * 60, label: tr('Programmation') },
    { day: 'mercredi', start: 14 * 60, end: 18 * 60, label: tr('Travail') },
    { day: 'jeudi', start: 8 * 60, end: 16 * 60, label: tr('Travail') },
    { day: 'vendredi', start: 9 * 60, end: 12 * 60, label: tr('Économie') },
    { day: 'samedi', start: 9 * 60, end: 13 * 60, label: tr('Travail') },
  ],
};
