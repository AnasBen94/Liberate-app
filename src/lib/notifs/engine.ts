/**
 * Moteur des rappels Liberate, inspiré de Duolingo mais réglé pour un engagement utile.
 * Fonction pure : à partir des réglages et de l'état du jour, il calcule les notifications
 * locales des 8 prochains jours. Aucun accès au téléphone ici : voir `scheduler.ts`.
 *
 * Règles principales (documentées dans le plan notifications) :
 * - un rappel par jour à « ton moment », ou à l'heure où tu fais vraiment tes quêtes (heure intelligente) ;
 * - rien si la quête du jour est déjà faite, rien pendant les heures de silence ;
 * - après une absence, des messages de reprise doux pendant une semaine, puis un dernier
 *   message et plus rien tant que l'appli n'est pas rouverte (pas de relance sans fin) ;
 * - au plus 2 messages par jour pour un adulte, 1 pour un mineur ou en mode calme ;
 * - mineurs : jamais entre 22 h et 8 h, pas d'alerte de série, pas de bilan poussé ;
 * - les textes tournent : un modèle vu récemment repasse derrière les autres (comme le
 *   « recovering bandit » de Duolingo, sans apprentissage tant qu'il n'y a pas de données).
 */

export type NotifType = 'daily' | 'comeback' | 'saver' | 'weekly' | 'pause' | 'photo';
export type NotifChannel = 'reminders' | 'streak' | 'weekly' | 'moments';

export interface NotifPrefs {
  /** La personne a dit oui aux rappels (et le téléphone les autorise). */
  enabled: boolean;
  /** Ton moment, en minutes depuis minuit (19 h 00 = 1140). */
  at: number;
  /** Caler le rappel sur l'heure habituelle des quêtes. */
  smartTime: boolean;
  /** Alerte de série le soir. */
  saver: boolean;
  /** Bilan du dimanche. */
  weekly: boolean;
  /** Un seul message par jour, sans alerte de série ni bilan. */
  calm: boolean;
  /** Heures de silence, en minutes depuis minuit. */
  quietStart: number;
  quietEnd: number;
  /** Pause : aucun message avant ce jour (AAAA-MM-JJ, inclus). */
  pausedUntil: string | null;
  /** Horaire temporaire (Ramadan, examens, travail de nuit…) jusqu'à ce jour inclus. */
  tempAt?: number | null;
  tempUntil?: string | null;
  /** Moment photo du jour (façon BeReal), si la personne a des amis. */
  photo?: boolean;
}

export interface NotifContext {
  now: Date;
  minor: boolean;
  prenom: string;
  streak: number;
  lastQuestDay: string | null;
  /** Titre (traduit) de la prochaine quête à faire, s'il y en a une. */
  nextQuest: string | null;
  questCount: number;
  /** Moments où des quêtes ont été validées (ms), les plus récents à la fin. */
  questTimes: number[];
  /** Dernier jour d'envoi de chaque modèle de texte. */
  lastSent: Record<string, string>;
  /** Alerte de série coupée jusqu'à ce jour (trop souvent ignorée). */
  saverMutedUntil: string | null;
  /** Gels de série en réserve : avec un gel, la série ne craint rien ce soir. */
  freezes?: number;
  /** Nombre d'amis (le moment photo n'a de sens qu'avec au moins un ami). */
  friends?: number;
}

export interface Template {
  id: string;
  type: NotifType;
  /** Clés de texte : `n_<id>_t` (titre) et `n_<id>_b` (message). */
  needs?: ('name' | 'quest' | 'streak' | 'days')[];
  /** Ton neutre, seul utilisé en mode calme. */
  calm?: boolean;
}

export const TEMPLATES: Template[] = [
  { id: 'd_plan', type: 'daily', needs: ['quest'], calm: true },
  { id: 'd_streak', type: 'daily', needs: ['streak'] },
  { id: 'd_name', type: 'daily', needs: ['name'] },
  { id: 'd_small', type: 'daily', calm: true },
  { id: 'c_soft', type: 'comeback', calm: true },
  { id: 'c_days', type: 'comeback', needs: ['days'], calm: true },
  { id: 'c_fresh', type: 'comeback' },
  { id: 's_evening', type: 'saver' },
  { id: 's_quick', type: 'saver' },
  { id: 'w_review', type: 'weekly' },
  { id: 'p_pause', type: 'pause', calm: true },
  { id: 'm_photo', type: 'photo', calm: true },
  { id: 'm_show', type: 'photo' },
];

export interface PlannedNotif {
  /** Stable pour un jour et un type : `daily-2026-12-14`. */
  id: string;
  type: NotifType;
  template: string;
  /** Moment d'envoi (ms). */
  at: number;
  day: string;
  channel: NotifChannel;
  url: string;
  /** Variables des textes. */
  vars: Record<string, string | number>;
}

/** Fenêtre de rappels après la dernière ouverture : 7 jours, puis un dernier message (Duolingo fait de même). */
export const WINDOW_DAYS = 7;
/** Heures de silence minimales des mineurs : 22 h - 8 h. */
export const MINOR_QUIET = { start: 22 * 60, end: 8 * 60 };
/** Écart minimal entre deux messages le même jour. */
export const MIN_GAP_MIN = 120;
/** Série à partir de laquelle l'alerte du soir a un sens. */
export const SAVER_MIN_STREAK = 3;
/** Un modèle revient à pleine priorité après ce nombre de jours. */
export const RECOVERY_DAYS = 3;

export const DEFAULT_PREFS: NotifPrefs = {
  enabled: false,
  at: 19 * 60,
  smartTime: true,
  saver: true,
  weekly: true,
  calm: false,
  quietStart: 22 * 60 + 30,
  quietEnd: 7 * 60,
  pausedUntil: null,
};

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const atMinute = (base: Date, dayOffset: number, minute: number) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, Math.floor(minute / 60), minute % 60, 0, 0);

const daysBetween = (a: string, b: string) => {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
};

/** Heures de silence réellement appliquées : celles de la personne, élargies à 22 h - 8 h pour un mineur. */
export function effectiveQuiet(prefs: NotifPrefs, minor: boolean) {
  if (!minor) return { start: prefs.quietStart, end: prefs.quietEnd };
  // Silence qui passe minuit : on garde le début le plus tôt et la fin la plus tardive.
  const start = Math.min(prefs.quietStart >= 12 * 60 ? prefs.quietStart : 24 * 60, MINOR_QUIET.start);
  const end = Math.max(prefs.quietEnd < 12 * 60 ? prefs.quietEnd : 0, MINOR_QUIET.end);
  return { start, end };
}

/** Vrai si la minute tombe dans le silence (qui peut passer minuit). */
export function inQuiet(minute: number, q: { start: number; end: number }) {
  return q.start > q.end ? minute >= q.start || minute < q.end : minute >= q.start && minute < q.end;
}

/** Ramène une heure hors du silence : 30 min avant s'il reste de la place le soir, sinon 15 min après la fin. */
export function outOfQuiet(minute: number, q: { start: number; end: number }) {
  if (!inQuiet(minute, q)) return minute;
  const before = q.start - 30;
  if (minute >= q.start && before >= q.end) return before;
  return q.end + 15;
}

/**
 * Heure intelligente : Duolingo envoie le rappel 23 h 30 après la dernière leçon, quand la personne
 * a déjà montré qu'elle est disponible. Ici : médiane de l'heure de la première quête des 7 derniers
 * jours actifs (sur 14 jours), moins 30 min. Il faut au moins 3 jours pour s'y fier.
 */
export function smartMinute(questTimes: number[], now: Date): number | null {
  const since = now.getTime() - 14 * 86400000;
  const firstOfDay = new Map<string, number>();
  for (const t of questTimes) {
    if (t < since || t > now.getTime()) continue;
    const d = new Date(t);
    const k = dayKey(d);
    const m = d.getHours() * 60 + d.getMinutes();
    if (!firstOfDay.has(k) || m < firstOfDay.get(k)!) firstOfDay.set(k, m);
  }
  const days = [...firstOfDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-7);
  if (days.length < 3) return null;
  const mins = days.map(([, m]) => m).sort((a, b) => a - b);
  const mid = Math.floor(mins.length / 2);
  const median = mins.length % 2 ? mins.at(mid)! : Math.round((mins.at(mid - 1)! + mins.at(mid)!) / 2);
  return Math.max(0, median - 30);
}

/**
 * Moment photo (façon BeReal) : une heure différente chaque jour, entre 12 h et 20 h, la même pour
 * tout le monde dans un même fuseau (tirée du jour), pour que les amis postent ensemble sans serveur.
 */
export function photoMinute(day: string, quiet: { start: number; end: number }) {
  const m = 12 * 60 + Math.floor(hash(`photo:${day}`) * 8 * 60);
  const rounded = m - (m % 5);
  return inQuiet(rounded, quiet) ? -1 : rounded;
}

/** Petit hachage stable, pour départager deux modèles sans hasard. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/**
 * Choix du texte : parmi les modèles possibles, celui qui n'a pas été vu depuis le plus longtemps
 * (priorité réduite pendant RECOVERY_DAYS jours après un envoi), départagé de façon stable.
 */
export function pickTemplate(
  type: NotifType,
  day: string,
  ctx: { has: Record<'name' | 'quest' | 'streak' | 'days', boolean>; calm: boolean; lastSent: Record<string, string> },
): Template | null {
  const pool = TEMPLATES.filter((t) => t.type === type && (!ctx.calm || t.calm) && (t.needs ?? []).every((n) => ctx.has[n]));
  if (!pool.length) return null;
  let best: Template | null = null;
  let bestScore = -1;
  for (const t of pool) {
    const last = ctx.lastSent[t.id];
    const since = last ? daysBetween(last, day) : Infinity;
    const recovery = since === Infinity ? 1 : Math.max(0, Math.min(1, since / RECOVERY_DAYS));
    const score = recovery + hash(`${day}:${t.id}`) * 0.01;
    if (score > bestScore) {
      best = t;
      bestScore = score;
    }
  }
  return best;
}

const CHANNEL: Record<NotifType, NotifChannel> = { daily: 'reminders', comeback: 'reminders', pause: 'reminders', saver: 'streak', weekly: 'weekly', photo: 'moments' };
const URL: Record<NotifType, string> = { daily: '/', comeback: '/', pause: '/', saver: '/', weekly: '/bilan', photo: '/amis' };
/** Ordre de priorité quand un jour dépasse son plafond : la valeur (bilan) passe avant la peur de perdre (série). */
const PRIORITY: Record<NotifType, number> = { daily: 0, comeback: 0, pause: 0, photo: 1, weekly: 2, saver: 3 };

/** Les notifications des 8 prochains jours. */
export function planNotifications(prefs: NotifPrefs, ctx: NotifContext): PlannedNotif[] {
  if (!prefs.enabled) return [];
  const now = ctx.now;
  const today = dayKey(now);
  const quiet = effectiveQuiet(prefs, ctx.minor);
  const calm = prefs.calm;
  const cap = ctx.minor || calm ? 1 : 2;
  const doneToday = ctx.lastQuestDay === today;
  const yesterday = dayKey(atMinute(now, -1, 0));
  const freezes = ctx.freezes ?? 0;
  const gapDays = ctx.lastQuestDay ? daysBetween(ctx.lastQuestDay, today) : Infinity;
  // Avec des gels en réserve, une série qui a manqué un jour ou deux reste en vie.
  const streakAlive = doneToday || ctx.lastQuestDay === yesterday || (ctx.streak > 0 && gapDays - 1 <= freezes);
  const lastSent = { ...ctx.lastSent };

  const smart = prefs.smartTime ? smartMinute(ctx.questTimes, now) : null;
  const dailyAt = outOfQuiet(smart ?? prefs.at, quiet);
  const saverAt = outOfQuiet(Math.max(dailyAt + MIN_GAP_MIN, quiet.start - 90), quiet);
  // Bilan du dimanche : 18 h, ou 11 h / 20 h si le rappel du jour tombe trop près.
  const weeklyAt =
    [18 * 60, 11 * 60, 20 * 60].find((m) => !inQuiet(m, quiet) && Math.abs(m - dailyAt) >= MIN_GAP_MIN) ?? -1;
  // Un gel en réserve protège déjà la série : pas d'alerte ce soir-là.
  const saverAllowed =
    !ctx.minor && !calm && prefs.saver && freezes === 0 && !(ctx.saverMutedUntil && ctx.saverMutedUntil >= today) && saverAt - dailyAt >= MIN_GAP_MIN;

  // Une pause choisie décale la fenêtre : les rappels reprennent le lendemain de la pause.
  const shift = prefs.pausedUntil && prefs.pausedUntil >= today ? daysBetween(today, prefs.pausedUntil) + 1 : 0;

  const candidates: { type: NotifType; k: number; minute: number; vars: Record<string, string | number>; afterPause: boolean }[] = [];
  for (let k = shift; k <= WINDOW_DAYS + shift; k++) {
    const j = k - shift;
    const afterPause = shift > 0;
    if (j === WINDOW_DAYS) {
      // Dernier message de la fenêtre : on prévient qu'on se tait.
      candidates.push({ type: 'pause', k, minute: prefs.tempAt != null && prefs.tempUntil && dayKey(atMinute(now, k, 0)) <= prefs.tempUntil ? outOfQuiet(prefs.tempAt, quiet) : dailyAt, vars: {}, afterPause });
      break;
    }
    const slotDay = dayKey(atMinute(now, k, 0));
    const useTemp = prefs.tempAt != null && !!prefs.tempUntil && slotDay <= prefs.tempUntil;
    const at = useTemp ? outOfQuiet(prefs.tempAt!, quiet) : dailyAt;
    if (prefs.photo && (ctx.friends ?? 0) > 0) {
      const pm = photoMinute(slotDay, quiet);
      if (pm >= 0) candidates.push({ type: 'photo', k, minute: pm, vars: {}, afterPause });
    }
    if (k === 0 && doneToday) continue;
    if (j <= 1 && !afterPause) {
      // Demain, la série n'est encore en vie que si la quête d'aujourd'hui est faite.
      const s = k === 0 ? (streakAlive ? ctx.streak : 0) : doneToday ? ctx.streak : 0;
      candidates.push({ type: 'daily', k, minute: at, vars: { streak: s }, afterPause });
      if (saverAllowed && !useTemp && s >= SAVER_MIN_STREAK) candidates.push({ type: 'saver', k, minute: saverAt, vars: { streak: s }, afterPause });
    } else if (j === 0) {
      candidates.push({ type: 'daily', k, minute: at, vars: { streak: 0 }, afterPause });
    } else {
      candidates.push({ type: 'comeback', k, minute: at, vars: { n: k }, afterPause });
    }
    const date = atMinute(now, k, 0);
    if (date.getDay() === 0 && !ctx.minor && !calm && prefs.weekly && weeklyAt >= 0) candidates.push({ type: 'weekly', k, minute: weeklyAt, vars: {}, afterPause });
  }

  const out: PlannedNotif[] = [];
  const perDay = new Map<number, number[]>();
  for (const c of candidates.sort((a, b) => a.k - b.k || PRIORITY[a.type] - PRIORITY[b.type])) {
    const when = atMinute(now, c.k, c.minute);
    const day = dayKey(when);
    if (when.getTime() < now.getTime() + 5 * 60000) continue;
    if (prefs.pausedUntil && day <= prefs.pausedUntil) continue;
    const taken = perDay.get(c.k) ?? [];
    if (taken.length >= cap) continue;
    if (taken.some((m) => Math.abs(m - c.minute) < MIN_GAP_MIN)) continue;
    const streak = Number(c.vars.streak ?? 0);
    const tpl = pickTemplate(c.type, day, {
      has: { name: !!ctx.prenom.trim(), quest: !!ctx.nextQuest, streak: streak >= 2, days: !c.afterPause },
      calm,
      lastSent,
    });
    if (!tpl) continue;
    lastSent[tpl.id] = day;
    perDay.set(c.k, [...taken, c.minute]);
    out.push({
      id: `${c.type}-${day}`,
      type: c.type,
      template: tpl.id,
      at: when.getTime(),
      day,
      channel: CHANNEL[c.type],
      url: URL[c.type],
      vars: { name: ctx.prenom.trim(), quest: ctx.nextQuest ?? '', count: ctx.questCount, ...c.vars },
    });
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * Bilan d'un message déjà parti, pour mesurer sans données sensibles : ouvert (touché) ou suivi
 * d'une quête dans les 2 heures (la « récompense » utilisée par Duolingo).
 */
export function outcomeOf(p: Pick<PlannedNotif, 'at'>, questTimes: number[], opened: boolean) {
  const converted = questTimes.some((t) => t >= p.at && t <= p.at + 2 * 3600000);
  return { opened, converted };
}
