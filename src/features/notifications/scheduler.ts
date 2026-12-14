import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { translate, type Lang, type TKey } from '@/i18n';
import { deviceLang } from '@/i18n/useI18n';
import { track } from '@/lib/analytics';
import { localDay } from '@/lib/progression';
import { questsFor } from '@/lib/quests';
import { dayKey, outcomeOf, planNotifications, type NotifContext, type NotifPrefs, type PlannedNotif } from '@/lib/notifs/engine';
import { isMinorProfile, useApp, type Settings } from '@/store/app';

import { questTitle } from '../welcome/content';

/**
 * Pont entre le moteur des rappels et le téléphone : lit l'état de l'appli, mesure les messages
 * déjà partis, puis remplace toutes les notifications locales programmées.
 * Notifications locales seulement : rien ne passe par un serveur, ça marche aussi hors ligne
 * (et en Chine continentale, où les services de push de Google ne sont pas joignables).
 */

type AppStateSnapshot = ReturnType<typeof useApp.getState>;

export const prefsFrom = (s: Settings, minor = false): NotifPrefs => ({
  enabled: s.reminder,
  at: s.reminderAt,
  smartTime: s.smartTime,
  // Pas d'alerte de série pour qui a masqué sa série.
  saver: s.streakAlert && s.showStreaks !== false,
  weekly: s.weeklyReview,
  calm: s.calmMode,
  quietStart: s.quietStart,
  quietEnd: s.quietEnd,
  pausedUntil: s.pausedUntil,
  tempAt: s.tempAt,
  tempUntil: s.tempUntil,
  // Le moment photo reste un choix : désactivé par défaut pour les 15-17 ans (voir l'écran Rappels).
  photo: s.photoMoment ?? !minor,
});

/** Mineur : d'après la date de naissance (l'âge enregistré peut dater). */
export const isMinor = (st: AppStateSnapshot, now = new Date()) => isMinorProfile(st.profile, now);

export function contextFrom(st: AppStateSnapshot, lang: Lang, now = new Date()): NotifContext {
  const today = localDay(now);
  const done = st.day === today ? st.done : [];
  const quests = st.plan ? questsFor(st.profile, st.plan, [], { program: st.program, timetable: st.timetable }) : [];
  const next = quests.find((q) => !done.includes(q.id)) ?? quests[0];
  return {
    now,
    minor: isMinor(st, now),
    prenom: st.profile.prenom,
    streak: st.streak,
    lastQuestDay: st.lastQuestDay,
    nextQuest: next ? questTitle(next, lang) : null,
    questCount: Math.max(1, quests.length),
    questTimes: st.questTimes,
    lastSent: st.notif.lastSent,
    saverMutedUntil: st.notif.saverMutedUntil,
    freezes: st.freezes,
    friends: st.friendCount,
  };
}

/** Plan des prochains rappels, pour l'écran « Prochains rappels » (y compris sur le web). */
export function upcoming(st: AppStateSnapshot, lang: Lang, now = new Date()) {
  return planNotifications(prefsFrom(st.settings, isMinor(st, now)), contextFrom(st, lang, now));
}

/** Texte d'un rappel dans la langue choisie. */
export function render(p: Pick<PlannedNotif, 'template' | 'vars'>, lang: Lang) {
  return {
    title: translate(lang, `n_${p.template}_t` as TKey, p.vars),
    body: translate(lang, `n_${p.template}_b` as TKey, p.vars),
  };
}

const CHANNELS = [
  { id: 'reminders', name: 'chReminders' as TKey, importance: AndroidImportance.DEFAULT },
  { id: 'streak', name: 'chStreak' as TKey, importance: AndroidImportance.DEFAULT },
  { id: 'weekly', name: 'chWeekly' as TKey, importance: AndroidImportance.LOW },
  { id: 'moments', name: 'chMoments' as TKey, importance: AndroidImportance.DEFAULT },
];

/** Bilan des messages partis depuis la dernière fois : rotation des textes et lassitude. */
function settleSent(st: AppStateSnapshot, lang: Lang, now: Date) {
  const n = st.notif;
  const past = n.planned.filter((p) => p.at <= now.getTime());
  if (!past.length) return;
  const lastSent = { ...n.lastSent };
  const ignored = { ...n.ignored };
  let saverMutedUntil = n.saverMutedUntil;
  for (const p of past) {
    const o = outcomeOf(p, st.questTimes, n.opened.includes(p.id));
    // Aucune donnée personnelle : type, modèle de texte, langue et résultat.
    track('notification_outcome', { type: p.type, template: p.template, lang, opened: o.opened, converted: o.converted });
    lastSent[p.template] = dayKey(new Date(p.at));
    ignored[p.type] = o.opened || o.converted ? 0 : (ignored[p.type] ?? 0) + 1;
    if (p.type === 'saver' && (ignored.saver ?? 0) >= 3) {
      // Trois alertes de série ignorées d'affilée : on se tait deux semaines.
      saverMutedUntil = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14));
      ignored.saver = 0;
      track('notification_muted', { type: 'saver', days: 14 });
    }
  }
  st.setNotif({ lastSent, ignored, saverMutedUntil, planned: n.planned.filter((p) => p.at > now.getTime()) });
}

async function run() {
  const st = useApp.getState();
  if (!st.hydrated || !st.onboarded || Platform.OS === 'web') return;
  const now = new Date();
  const lang = st.lang ?? deviceLang();
  settleSent(st, lang, now);

  const fresh = useApp.getState();
  if (!fresh.settings.reminder) {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    fresh.setNotif({ planned: [] });
    return;
  }
  const perm = await Notifications.getPermissionsAsync().catch(() => null);
  if (!perm?.granted) {
    fresh.setNotif({ planned: [] });
    return;
  }
  const plan = upcoming(fresh, lang, now);
  if (Platform.OS === 'android') {
    for (const c of CHANNELS) {
      await Notifications.setNotificationChannelAsync(c.id, { name: translate(lang, c.name), importance: c.importance }).catch(() => {});
    }
  }
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  const scheduled: typeof fresh.notif.planned = [];
  for (const p of plan) {
    const text = render(p, lang);
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: p.id,
        content: { ...text, data: { id: p.id, url: p.url, type: p.type, template: p.template } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: p.channel },
      });
      scheduled.push({ id: p.id, type: p.type, template: p.template, at: p.at });
    } catch {
      // Un rappel refusé par le système n'empêche pas les autres.
    }
  }
  fresh.setNotif({ planned: scheduled });
}

let inflight: Promise<void> | null = null;
let again = false;

/** Recalcule et reprogramme les rappels. Les appels qui se chevauchent sont regroupés. */
export function syncNotifications(): Promise<void> {
  if (inflight) {
    again = true;
    return inflight;
  }
  inflight = run()
    .catch(() => {})
    .finally(() => {
      inflight = null;
      if (again) {
        again = false;
        void syncNotifications();
      }
    });
  return inflight;
}

/**
 * Demande l'autorisation au système, seulement après un écran qui explique ce que les rappels
 * apportent (pré-autorisation : on ne grille pas la seule demande possible sur iPhone).
 * Sur le web, on active sans demander : l'aperçu montre ce qui serait envoyé.
 */
export async function enableReminders(source: 'onboarding' | 'settings'): Promise<boolean> {
  let granted = true;
  if (Platform.OS !== 'web') {
    try {
      const current = await Notifications.getPermissionsAsync();
      granted = current.granted || (current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
    } catch {
      granted = false;
    }
  }
  track('notification_permission', { granted, source });
  useApp.getState().updateSettings({ reminder: granted });
  if (granted) await syncNotifications();
  return granted;
}

export async function disableReminders() {
  useApp.getState().updateSettings({ reminder: false });
  track('notification_settings_changed', { key: 'reminder', value: false });
  await syncNotifications();
}

/** Les notifications sont-elles bloquées dans les réglages du téléphone ? */
export async function remindersBlocked(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const perm = await Notifications.getPermissionsAsync().catch(() => null);
  return !!perm && !perm.granted && !perm.canAskAgain;
}
