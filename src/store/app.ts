import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Lang } from '@/i18n';
import { applyLang, tr } from '@/i18n/tr';
import { track } from '@/lib/analytics';
import { setHaptics } from '@/lib/device';
import { paywallEnabled } from '@/lib/purchases';
import { irlCheckInOpen, type IrlEvent, type Plan as IrlPlan } from '@/lib/irl';
import { DUO_BONUS_XP, isDuoQuest, type Duo, type DuoWord } from '@/lib/duo';
import { DETOX_DAYS, detoxOver, type Detox } from '@/lib/life';
import { FREE_CHAT_PER_DAY, type ChatMsg } from '@/lib/ai';
import { addEvent, removeEvent } from '@/lib/integrations/calendar';
import type { ImportResult, Program, Timetable } from '@/lib/organizer';
import { finishedFirstRun, newFirstRun, emptyDraft, type FirstRun } from '@/lib/firstRun';
import { DEFAULT_PREFS, type NotifType } from '@/lib/notifs/engine';
import { buildPlan } from '@/lib/plan';
import { emptyProfile, fmtTime } from '@/lib/profile';
import { addXp, applyStreak, localDay, openChest, refillFreezes, type BadgeId, type ChestResult } from '@/lib/progression';
import { ageFrom } from '@/lib/birthdate';
import { questsFor } from '@/lib/quests';
import { deleteDocument, pushDocument, pushProfile, pushQuest, type RemoteAccount } from '@/lib/sync';
import type { Friend } from '@/lib/social/types';
import type { CustomGoal, SleepEntry } from '@/lib/trackers';
import type { Meal, Plan, Profile, Quest } from '@/lib/types';

export interface QuestOutcome {
  quest: Quest;
  chest: ChestResult;
  gained: number;
  leveledUp: boolean;
  level: number;
  streak: number;
  streakUp: boolean; // première quête du jour : la série avance
}

export interface Settings {
  haptics: boolean;
  /** Rappels activés (la personne a dit oui et le téléphone les autorise). */
  reminder: boolean;
  /** Ancienne heure du rappel (avant les minutes) : gardée pour les données déjà enregistrées. */
  reminderHour: number;
  /** « Ton moment », en minutes depuis minuit. */
  reminderAt: number;
  /** Caler le rappel sur l'heure habituelle des quêtes. */
  smartTime: boolean;
  /** Alerte de série le soir. */
  streakAlert: boolean;
  /** Bilan du dimanche. */
  weeklyReview: boolean;
  /** Un seul rappel par jour, sans alerte ni bilan. */
  calmMode: boolean;
  /** Heures de silence, en minutes depuis minuit. */
  quietStart: number;
  quietEnd: number;
  /** Pause des rappels jusqu'à ce jour inclus (AAAA-MM-JJ). */
  pausedUntil: string | null;
  /** Horaire temporaire (Ramadan, examens, travail de nuit) jusqu'à ce jour inclus. */
  tempAt: number | null;
  tempUntil: string | null;
  /** Moment photo du jour avec les amis (façon BeReal). null = réglage par défaut : oui pour un adulte, non pour un 15-17 ans. */
  photoMoment: boolean | null;
  /** « Ne pas déranger » automatique pendant les séances et les minuteurs focus. */
  autoFocus: boolean;
  /** iPhone : la personne a réglé l'activation automatique de Concentration pour Liberate. */
  iosFocusSetup: boolean;
  /** Afficher la série (flamme, paliers). Coupable à tout moment, pour tout le monde. */
  showStreaks: boolean;
  /** Stories entre amis. null = réglage par défaut : oui pour un adulte, non pour un 15-17 ans. */
  stories: boolean | null;
  /** « Lu » dans les discussions. null = réglage par défaut : oui pour un adulte, non pour un 15-17 ans. */
  readReceipts: boolean | null;
}

/**
 * Réglages sociaux une fois les valeurs par défaut appliquées. Pour les 15-17 ans, ce qui pousse à
 * revenir (stories éphémères, « Lu ») est désactivé par défaut, comme le recommandent les lignes
 * directrices européennes (DSA, article 28) ; ils peuvent l'activer eux-mêmes.
 */
export function socialPrefs(s: Settings, minor: boolean) {
  return { stories: s.stories ?? !minor, readReceipts: s.readReceipts ?? !minor, showStreaks: s.showStreaks };
}

/** XP d'une story : une story de quête rapporte plus, et chaque gain est plafonné par jour. */
export const STORY_XP = { quest: 15, free: 5 } as const;
export const STORY_XP_PER_DAY = { quest: 3, free: 1 } as const;

/** Liens avec le téléphone. Tout est coupé tant que la personne ne l'a pas choisi. */
export interface Integrations {
  /** Lire l'agenda pour proposer des créneaux libres. */
  calendarRead: boolean;
  /** Ajouter séances et sorties dans un calendrier « Liberate ». */
  calendarWrite: boolean;
  /** Santé / Health Connect : nuit importée dans le journal. */
  healthSleep: boolean;
  /** Santé / Health Connect : pas du jour dans le journal. */
  healthSteps: boolean;
  /** Santé / Health Connect : séances guidées enregistrées. */
  healthWorkouts: boolean;
  /** « seance-… » ou « irl-… » → événement créé dans l'agenda. */
  events: Record<string, { id: string; start: number }>;
}

export interface Training {
  splitId: string | null; // null : split conseillé
  next: number; // prochain jour du split
  swaps: Record<string, string>; // « split:jour:emplacement » → exercice choisi
}

/** 15-17 ans : d'après la date de naissance, sinon l'âge enregistré. */
export function isMinorProfile(p: { naissance?: string | null; age: number | null }, now = new Date()) {
  const age = p.naissance ? ageFrom(p.naissance, now) : p.age;
  return age != null && age < 18;
}

/** Mémoire des rappels, sur le téléphone seulement. */
export interface NotifMemory {
  /** Ce qui est programmé en ce moment (pour mesurer à la prochaine ouverture). */
  planned: { id: string; type: NotifType; template: string; at: number }[];
  /** Dernier jour d'envoi de chaque modèle de texte (rotation). */
  lastSent: Record<string, string>;
  /** Messages ignorés d'affilée, par type. */
  ignored: Partial<Record<NotifType, number>>;
  /** Alerte de série coupée jusqu'à ce jour (ignorée 3 fois de suite). */
  saverMutedUntil: string | null;
  /** Messages touchés par la personne. */
  opened: string[];
}

interface AppState {
  hydrated: boolean;
  /** Langue choisie ; null : celle de l'appareil. */
  lang: Lang | null;
  /** Progression du premier lancement (reprise après interruption, accueil sur l'écran du jour). */
  firstRun: FirstRun;
  onboarded: boolean;
  paywallSeen: boolean;
  premium: boolean;
  trialEndsAt: string | null;
  userId: string | null;
  profile: Profile;
  plan: Plan | null;
  coach: string;
  // progression
  xp: number;
  level: number;
  streak: number;
  lastQuestDay: string | null;
  badges: BadgeId[];
  firstChest: boolean;
  // jour en cours
  day: string;
  done: string[];
  meals: Meal[];
  history: Record<string, number>; // XP gagnés par jour
  log: Record<string, string[]>; // quêtes validées par jour (pour les séries par habitude)
  // sorties IRL
  interested: string[];
  irlPlans: IrlPlan[];
  // IA
  program: Program | null;
  timetable: Timetable | null;
  chat: ChatMsg[];
  chatUsed: { day: string; count: number };
  lastWeights: Record<string, number>;
  settings: Settings;
  notif: NotifMemory;
  questTimes: number[];
  /** Gels de série en réserve, semaine de la dernière recharge, jours couverts. */
  freezes: number;
  freezeWeek: string | null;
  frozenDays: string[];
  lastFreezeUse: { day: string; count: number; streak: number } | null;
  /** Semaines (lundi) où la question « utile ? » du bilan a reçu une réponse. */
  reviewAnswers: Record<string, boolean>;
  /** Mes quêtes à deux, telles que lues la dernière fois : elles restent là sans réseau. */
  duos: Duo[];
  duosDay: string;
  /** Mes amis, gardés pour afficher noms et photos sans réseau. */
  friends: Friend[];
  setFriends: (friends: Friend[]) => void;
  /** Validations et mots pas encore envoyés (hors connexion) : renvoyés dès que possible. */
  duoQueue: { duoId: string; day: string; word: DuoWord | null }[];
  /** Dernier jour où le bonus à deux a été donné, par duo. */
  duoBonus: Record<string, string>;
  /** Dernier jour où j'ai encouragé l'autre, par duo. */
  duoNudge: Record<string, string>;
  setDuos: (duos: Duo[], day: string) => void;
  queueDuo: (duoId: string, day: string, word: DuoWord | null) => void;
  dropDuoQueue: (sent: { duoId: string; day: string; word: DuoWord | null }) => void;
  markDuoNudged: (duoId: string) => void;
  /** Défi 14 jours. */
  detox: Detox | null;
  startDetox: (before: number) => void;
  noteDetox: (held: boolean) => void;
  finishDetox: (after: number) => void;
  clearDetox: () => void;
  /** Nombre d'amis (cache), pour ne proposer le moment photo qu'à ceux qui en ont. */
  friendCount: number;
  seenStories: string[];
  /** Dernière lecture de chaque discussion, gardée sur le téléphone (même quand « Lu » est coupé). */
  chatReadAt: Record<string, number>;
  markChatRead: (friendId: string) => void;
  storyXp: { day: string; quest: number; free: number };
  markStoriesSeen: (ids: string[]) => void;
  /** XP pour une story publiée (0 au-delà du plafond du jour). */
  rewardStory: (kind: 'quest' | 'free') => number;
  setFriendCount: (n: number) => void;
  tracks: Record<string, Record<string, number>>;
  sleepLog: Record<string, SleepEntry>;
  customGoals: CustomGoal[];
  targets: Record<string, number>;
  training: Training;
  integrations: Integrations;
  updateIntegrations: (patch: Partial<Omit<Integrations, 'events'>>) => void;
  linkEvent: (key: string, ev: { id: string; start: number } | null) => void;
  setSplit: (id: string) => void;
  swapExercise: (key: string, exId: string) => void;
  finishSplitDay: (dayIndex: number, days: number) => void;
  addTrack: (id: string, delta: number) => void;
  setTrack: (id: string, value: number) => void;
  logSleep: (entry: SleepEntry) => void;
  addCustomGoal: (g: Omit<CustomGoal, 'id'>) => string;
  removeCustomGoal: (id: string) => void;
  setTarget: (id: string, value: number) => void;

  setHydrated: () => void;
  setLang: (lang: Lang) => void;
  setFirstRun: (patch: Partial<FirstRun>) => void;
  restoreAccount: (account: RemoteAccount, userId: string) => void;
  completeOnboarding: (p: Profile, plan: Plan, userId: string | null, coach: string) => void;
  updateProfile: (p: Profile) => void;
  /** Photo, couleur ou titre : sans recalculer le plan ni changer le message du coach. */
  updateIdentity: (patch: Pick<Partial<Profile>, 'photo' | 'photoPath' | 'color' | 'title' | 'picMode' | 'memoji' | 'portrait' | 'avatarImage' | 'avatarPath' | 'atelier'>) => void;
  updatePlan: (patch: Partial<Plan>) => void;
  setPaywallResult: (premium: boolean, trialDays: number) => void;
  rollDay: () => void;
  completeQuest: (questId: string) => QuestOutcome | null;
  addMeal: (m: Omit<Meal, 'id' | 'at'>) => void;
  removeMeal: (id: string) => void;
  setHealthConsent: (v: boolean) => void;
  toggleInterest: (eventId: string) => void;
  goToEvent: (e: IrlEvent, friends?: string[]) => IrlPlan;
  addIrlPlan: (pl: Omit<IrlPlan, 'id' | 'checkedIn'>) => IrlPlan;
  removeIrlPlan: (id: string) => void;
  todayPlans: () => IrlPlan[];
  applyImport: (r: ImportResult) => void;
  removeDocument: (kind: 'programme' | 'emploi-du-temps') => void;
  pushChat: (m: ChatMsg) => void;
  markChatUsed: () => void;
  chatLeft: () => number;
  saveWeights: (w: Record<string, number>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setNotif: (patch: Partial<NotifMemory>) => void;
  /** Recharge des gels du lundi (à l'ouverture d'Aujourd'hui). */
  refreshFreezes: () => void;
  dismissFreezeNotice: () => void;
  answerReview: (week: string, useful: boolean) => void;
  markNotifOpened: (id: string) => void;
  reset: () => void;
}

const initial = () => ({
  lang: null as Lang | null,
  firstRun: newFirstRun(),
  onboarded: false,
  paywallSeen: false,
  premium: false,
  trialEndsAt: null as string | null,
  userId: null as string | null,
  profile: emptyProfile(),
  plan: null as Plan | null,
  coach: '',
  xp: 0,
  level: 1,
  streak: 0,
  lastQuestDay: null as string | null,
  badges: [] as BadgeId[],
  firstChest: true,
  day: localDay(),
  done: [] as string[],
  meals: [] as Meal[],
  history: {} as Record<string, number>,
  log: {} as Record<string, string[]>,
  interested: [] as string[],
  irlPlans: [] as IrlPlan[],
  program: null as Program | null,
  timetable: null as Timetable | null,
  chat: [] as ChatMsg[],
  chatUsed: { day: localDay(), count: 0 },
  // Dernières charges utilisées, par exercice : la prochaine séance repart de là.
  lastWeights: {} as Record<string, number>,
  settings: {
    haptics: true,
    reminder: false,
    reminderHour: 19,
    reminderAt: DEFAULT_PREFS.at,
    smartTime: DEFAULT_PREFS.smartTime,
    streakAlert: DEFAULT_PREFS.saver,
    weeklyReview: DEFAULT_PREFS.weekly,
    calmMode: DEFAULT_PREFS.calm,
    quietStart: DEFAULT_PREFS.quietStart,
    quietEnd: DEFAULT_PREFS.quietEnd,
    pausedUntil: null,
    tempAt: null,
    tempUntil: null,
    photoMoment: null,
    autoFocus: true,
    iosFocusSetup: false,
    showStreaks: true,
    stories: null,
    readReceipts: null,
  } as Settings,
  // Stories déjà vues (les 300 dernières) et XP de stories gagnés aujourd'hui.
  seenStories: [] as string[],
  chatReadAt: {} as Record<string, number>,
  storyXp: { day: localDay(), quest: 0, free: 0 },
  // Rappels : ce qui est programmé, ce qui a été envoyé et ouvert, pour mesurer et ne pas lasser.
  notif: { planned: [], lastSent: {}, ignored: {}, saverMutedUntil: null, opened: [] } as NotifMemory,
  // Moments où des quêtes ont été validées (pour l'heure intelligente et la mesure des rappels).
  questTimes: [] as number[],
  freezes: 1,
  freezeWeek: null as string | null,
  frozenDays: [] as string[],
  lastFreezeUse: null as { day: string; count: number; streak: number } | null,
  reviewAnswers: {} as Record<string, boolean>,
  friendCount: 0,
  duos: [] as Duo[],
  duosDay: localDay(),
  friends: [] as Friend[],
  duoQueue: [] as { duoId: string; day: string; word: DuoWord | null }[],
  duoBonus: {} as Record<string, string>,
  duoNudge: {} as Record<string, string>,
  detox: null as Detox | null,
  training: { splitId: null, next: 0, swaps: {} } as Training,
  integrations: { calendarRead: false, calendarWrite: false, healthSleep: false, healthSteps: false, healthWorkouts: false, events: {} } as Integrations,
  // Journal : valeurs par suivi et par jour, nuits, objectifs perso, objectifs ajustés à la main.
  tracks: {} as Record<string, Record<string, number>>,
  sleepLog: {} as Record<string, SleepEntry>,
  customGoals: [] as CustomGoal[],
  targets: {} as Record<string, number>,
});

/** On garde 120 jours d'historique par suivi. */
const trim = <T,>(m: Record<string, T>): Record<string, T> => {
  const keep = Object.keys(m).sort().slice(-120);
  const out: Record<string, T> = {};
  for (const k of keep) out[k] = m[k];
  return out;
};

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      ...initial(),

      setHydrated: () => set({ hydrated: true }),

      setLang: (lang) => {
        set({ lang });
        track('language_changed', { lang });
        // Le reste de l'appli suit : redémarrage dans la nouvelle langue.
        setTimeout(() => void applyLang(lang), 300);
      },

      setFirstRun: (patch) => set((st) => ({ firstRun: { ...st.firstRun, ...patch } })),

      // Connexion d'une personne déjà inscrite : on reprend son profil, son plan et sa progression.
      restoreAccount: (a, userId) => {
        set({
          profile: a.profile,
          plan: a.plan,
          userId,
          coach: '',
          onboarded: true,
          xp: a.progress?.xp ?? 0,
          level: a.progress?.level ?? 1,
          streak: a.progress?.streak ?? 0,
          badges: (a.progress?.badges ?? []) as BadgeId[],
          lastQuestDay: a.progress?.lastQuestDay ?? null,
          day: localDay(),
          done: [],
          firstRun: finishedFirstRun(),
        });
      },

      completeOnboarding: (profile, plan, userId, coach) => {
        set({ profile, plan, userId, coach, onboarded: true, day: localDay(), done: [] });
        track('onboarding_completed', { goals: profile.goals, sante: profile.consent.sante });
        if (userId) void pushProfile(userId, profile, plan);
      },

      updateProfile: (profile) => {
        const plan = buildPlan(profile);
        set({ profile, plan, coach: tr('C\'est noté, {0}. Tes quêtes et ton plan sont à jour.', profile.prenom) });
        const { userId } = get();
        if (userId) void pushProfile(userId, profile, plan);
      },

      updateIdentity: (patch) => {
        const profile = { ...get().profile, ...patch };
        set({ profile });
        const { userId, plan } = get();
        if (userId && plan && ('color' in patch || 'title' in patch || 'picMode' in patch || 'memoji' in patch || 'portrait' in patch || 'atelier' in patch)) void pushProfile(userId, profile, plan);
      },

      updatePlan: (patch) => {
        const plan = get().plan;
        if (!plan) return;
        const next = { ...plan, ...patch };
        set({ plan: next });
        const { userId, profile } = get();
        if (userId) void pushProfile(userId, profile, next);
      },

      setPaywallResult: (premium, trialDays) => {
        const ends = trialDays > 0 ? new Date(Date.now() + trialDays * 86400000).toISOString() : null;
        set({ paywallSeen: true, premium: premium || get().premium, trialEndsAt: premium ? ends : get().trialEndsAt });
      },

      markChatRead: (friendId) => set({ chatReadAt: { ...get().chatReadAt, [friendId]: Date.now() } }),

      markStoriesSeen: (ids) => {
        const seen = get().seenStories;
        const add = ids.filter((id) => !seen.includes(id));
        if (add.length) set({ seenStories: [...seen, ...add].slice(-300) });
      },

      rewardStory: (kind) => {
        const s = get();
        const today = localDay();
        const used = s.storyXp.day === today ? s.storyXp : { day: today, quest: 0, free: 0 };
        if (used[kind] >= STORY_XP_PER_DAY[kind]) {
          set({ storyXp: used });
          return 0;
        }
        const gained = STORY_XP[kind];
        const lv = addXp({ xp: s.xp, level: s.level }, gained);
        set({
          xp: lv.xp,
          level: lv.level,
          history: { ...s.history, [today]: (s.history[today] ?? 0) + gained },
          storyXp: { ...used, [kind]: used[kind] + 1 },
        });
        track('story_posted', { kind, xp: gained });
        if (lv.leveledUp) track('level_up', { level: lv.level });
        return gained;
      },

      rollDay: () => {
        const today = localDay();
        if (get().day !== today) set({ day: today, done: [], meals: [] });
        // Nouvelle journée : personne n'a encore fait sa quête à deux.
        if (get().duosDay !== today) set({ duosDay: today, duos: get().duos.map((d) => ({ ...d, meToday: false, friendToday: false, word: null })) });
      },

      completeQuest: (questId) => {
        get().rollDay();
        const s = get();
        if (s.done.includes(questId) || !s.plan) return null;
        const quest = questsFor(s.profile, s.plan, s.todayPlans(), { program: s.program, timetable: s.timetable, duos: s.duos }).find((q) => q.id === questId);
        if (!quest) return null;
        // Une sortie IRL se valide sur place : pas avant 30 minutes avant l'heure prévue.
        const irl = s.irlPlans.find((pl) => `irl-${pl.id}` === questId);
        if (irl && !irlCheckInOpen(irl.time)) {
          set({ coach: tr('Rendez-vous à {0} pour « {1} ». Tu pourras valider sur place à partir de {2}.', fmtTime(irl.time), irl.title, fmtTime(irl.time - 30)) });
          return null;
        }
        const chest = openChest(s.badges, s.firstChest);
        const gained = quest.xp + chest.bonusXp;
        const lv = addXp({ xp: s.xp, level: s.level }, gained);
        const badges = chest.badge && !s.badges.includes(chest.badge) ? [...s.badges, chest.badge] : s.badges;
        const today = s.day;
        // Gels de série : recharge du lundi, puis couverture automatique des jours manqués.
        const refill = refillFreezes(s.freezes, s.freezeWeek, today, isMinorProfile(s.profile));
        const applied = applyStreak(s.streak, s.lastQuestDay, today, refill.stock);
        const streak = applied.streak;
        const streakUp = s.lastQuestDay !== today;
        // On garde 120 jours d'historique par quête.
        const keep = Object.keys(s.log).sort().slice(-119);
        const log: Record<string, string[]> = {};
        for (const d of keep) log[d] = s.log[d];
        const duo = isDuoQuest(questId) ? s.duos.find((d) => questId === `duo-${d.id}`) : undefined;
        // Au journal, une quête à deux garde son activité (« duo-marche »), pas le numéro du duo.
        const base = questId.startsWith('irl-') ? 'irl' : duo ? `duo-${duo.quest}` : questId;
        log[today] = [...(log[today] ?? []), base];
        const irlPlans = questId.startsWith('irl-')
          ? s.irlPlans.map((pl) => (`irl-${pl.id}` === questId ? { ...pl, checkedIn: true } : pl))
          : s.irlPlans;
        set({
          irlPlans,
          done: [...s.done, questId],
          xp: lv.xp,
          level: lv.level,
          badges,
          firstChest: false,
          streak,
          lastQuestDay: today,
          coach: quest.coachDone,
          history: { ...s.history, [today]: (s.history[today] ?? 0) + gained },
          log,
          questTimes: [...s.questTimes, Date.now()].slice(-60),
          freezes: refill.stock - applied.used,
          freezeWeek: refill.week,
          frozenDays: applied.used ? [...s.frozenDays, ...applied.frozen].slice(-30) : s.frozenDays,
          lastFreezeUse: applied.used ? { day: today, count: applied.used, streak } : s.lastFreezeUse,
        });
        if (duo) get().queueDuo(duo.id, today, null);
        if (applied.used) track('streak_freeze_used', { count: applied.used, streak });
        track('quest_completed', { quest: questId, tier: chest.tier });
        // Première vraie action après le premier lancement.
        if (!s.firstRun.firstActionDone) {
          set({ firstRun: { ...s.firstRun, firstActionDone: true, homeWelcomeSeen: true } });
          track('first_action', { kind: 'quest' });
        }
        if (lv.leveledUp) track('level_up', { level: lv.level });
        if (s.userId) void pushQuest(s.userId, today, questId, gained, { xp: lv.xp, level: lv.level, streak, badges });
        return { quest, chest, gained, leveledUp: lv.leveledUp, level: lv.level, streak, streakUp };
      },

      addMeal: (m) => {
        get().rollDay();
        const meal: Meal = { ...m, id: Math.random().toString(36).slice(2), at: new Date().toISOString() };
        set({ meals: [...get().meals, meal] });
        track('meal_logged', { method: 'quick_add' });
      },

      removeMeal: (id) => set({ meals: get().meals.filter((m) => m.id !== id) }),

      setHealthConsent: (v) => {
        const profile = { ...get().profile, consent: { ...get().profile.consent, sante: v, date: new Date().toISOString() } };
        get().updateProfile(profile);
      },

      toggleInterest: (eventId) => {
        const list = get().interested;
        set({ interested: list.includes(eventId) ? list.filter((x) => x !== eventId) : [...list, eventId] });
      },

      goToEvent: (e, friends) => {
        const existing = get().irlPlans.find((pl) => pl.eventId === e.id);
        if (existing) return existing;
        return get().addIrlPlan({ title: e.title, venue: e.venue, day: e.day, time: e.start, friends: friends ?? [], eventId: e.id });
      },

      addIrlPlan: (pl) => {
        const plan: IrlPlan = { ...pl, id: Math.random().toString(36).slice(2, 10), checkedIn: false };
        const today = localDay();
        // On garde les plans à venir et ceux du jour, triés par date.
        const irlPlans = [...get().irlPlans.filter((x) => x.day >= today), plan].sort((a, b) =>
          a.day === b.day ? a.time - b.time : a.day < b.day ? -1 : 1,
        );
        set({ irlPlans });
        track('irl_plan_created', { fromEvent: !!pl.eventId, friends: pl.friends.length });
        // Agenda relié : la sortie y apparaît, avec un rappel une heure avant.
        if (get().integrations.calendarWrite) {
          const [y, m, d] = plan.day.split('-').map(Number);
          const start = new Date(y, m - 1, d, Math.floor(plan.time / 60), plan.time % 60);
          const who = plan.friends.length ? tr('Avec {0}. ', plan.friends.join(', ')) : '';
          void addEvent({ title: plan.title, start, end: new Date(start.getTime() + 2 * 3600_000), location: plan.venue, notes: `${who}Sortie prévue avec Liberate.`, alarmMin: 60 }).then(
            (evId) => evId && get().linkEvent(`irl-${plan.id}`, { id: evId, start: start.getTime() }),
          );
        }
        return plan;
      },

      removeIrlPlan: (id) => {
        set({ irlPlans: get().irlPlans.filter((x) => x.id !== id) });
        const ev = get().integrations.events[`irl-${id}`];
        if (ev) {
          void removeEvent(ev.id);
          get().linkEvent(`irl-${id}`, null);
        }
      },

      todayPlans: () => get().irlPlans.filter((pl) => pl.day === get().day),

      applyImport: (r) => {
        if (r.kind === 'programme') set({ program: r.program });
        else set({ timetable: r.timetable });
        track('ai_import_applied', { kind: r.kind });
        const { userId } = get();
        if (userId) void pushDocument(userId, r.kind, r.kind === 'programme' ? r.program : r.timetable);
      },

      removeDocument: (kind) => {
        set(kind === 'programme' ? { program: null } : { timetable: null });
        const { userId } = get();
        if (userId) void deleteDocument(userId, kind);
      },

      // On garde les 60 derniers messages sur l'appareil.
      pushChat: (m) => set({ chat: [...get().chat, m].slice(-60) }),

      markChatUsed: () => {
        const today = localDay();
        const u = get().chatUsed;
        set({ chatUsed: u.day === today ? { day: today, count: u.count + 1 } : { day: today, count: 1 } });
      },

      chatLeft: () => {
        const s = get();
        if (s.premium || !paywallEnabled) return Infinity;
        const used = s.chatUsed.day === localDay() ? s.chatUsed.count : 0;
        return Math.max(0, FREE_CHAT_PER_DAY - used);
      },

      setSplit: (id) => {
        set({ training: { ...get().training, splitId: id, next: 0 } });
        track('split_selected', { split: id });
      },

      swapExercise: (key, exId) => set({ training: { ...get().training, swaps: { ...get().training.swaps, [key]: exId } } }),

      // Séance du split terminée : la prochaine fois, on passe au jour suivant.
      finishSplitDay: (dayIndex, days) => set({ training: { ...get().training, next: (dayIndex + 1) % Math.max(1, days) } }),

      addTrack: (id, delta) => {
        const day = localDay();
        const cur = get().tracks[id] ?? {};
        const value = Math.max(0, Math.round(((cur[day] ?? 0) + delta) * 100) / 100);
        set({ tracks: { ...get().tracks, [id]: trim({ ...cur, [day]: value }) } });
        track('tracker_logged', { tracker: id });
      },

      setTrack: (id, value) => {
        const cur = get().tracks[id] ?? {};
        set({ tracks: { ...get().tracks, [id]: trim({ ...cur, [localDay()]: value }) } });
        track('tracker_logged', { tracker: id });
      },

      // La nuit est rangée au jour du réveil.
      logSleep: (entry) => {
        set({ sleepLog: trim({ ...get().sleepLog, [localDay()]: entry }) });
        track('tracker_logged', { tracker: 'sommeil' });
      },

      addCustomGoal: (g) => {
        const id = 'perso-' + Math.random().toString(36).slice(2, 8);
        set({ customGoals: [...get().customGoals, { ...g, id }] });
        track('custom_goal_created', { unit: g.unit, period: g.period });
        return id;
      },

      removeCustomGoal: (id) => {
        const { [id]: _t, ...tracks } = get().tracks;
        const { [id]: _g, ...targets } = get().targets;
        set({ customGoals: get().customGoals.filter((g) => g.id !== id), tracks, targets });
      },

      setTarget: (id, value) => set({ targets: { ...get().targets, [id]: value } }),

      updateIntegrations: (patch) => {
        set({ integrations: { ...get().integrations, ...patch } });
        for (const [k, v] of Object.entries(patch)) track('integration_changed', { integration: k, on: !!v });
      },

      // On oublie les événements passés depuis plus d'un mois.
      linkEvent: (key, ev) => {
        const old = Date.now() - 30 * 86400000;
        const events = Object.fromEntries(Object.entries(get().integrations.events).filter(([k, e]) => k !== key && e.start > old));
        if (ev) events[key] = ev;
        set({ integrations: { ...get().integrations, events } });
      },

      saveWeights: (w) => set({ lastWeights: { ...get().lastWeights, ...w } }),

      updateSettings: (patch) => {
        const settings = { ...get().settings, ...patch };
        set({ settings });
        setHaptics(settings.haptics);
      },

      setNotif: (patch) => set({ notif: { ...get().notif, ...patch } }),
      refreshFreezes: () => {
        const s = get();
        const r = refillFreezes(s.freezes, s.freezeWeek, localDay(), isMinorProfile(s.profile));
        if (r.week !== s.freezeWeek || r.stock !== s.freezes) set({ freezes: r.stock, freezeWeek: r.week });
      },
      setDuos: (duos, day) => {
        const s = get();
        // Ce qui est fait ici compte déjà pour moi, même si le serveur ne le sait pas encore.
        const mine = (d: Duo) => d.meToday || s.duoQueue.some((q) => q.duoId === d.id && q.day === day) || (s.day === day && s.done.includes(`duo-${d.id}`));
        const next = duos.map((d) => (mine(d) ? { ...d, meToday: true } : d));
        // Les deux l'ont faite : un bonus, une fois par jour et par duo.
        const won = next.filter((d) => d.status === 'active' && d.meToday && d.friendToday && s.duoBonus[d.id] !== day);
        const alive = new Set(next.map((d) => d.id));
        const kept = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).filter(([id]) => alive.has(id)));
        const lv = addXp({ xp: s.xp, level: s.level }, won.length * DUO_BONUS_XP);
        set({
          duos: next,
          duosDay: day,
          duoBonus: { ...kept(s.duoBonus), ...Object.fromEntries(won.map((d) => [d.id, day])) },
          duoNudge: kept(s.duoNudge),
          ...(won.length ? { xp: lv.xp, level: lv.level, history: { ...s.history, [day]: (s.history[day] ?? 0) + won.length * DUO_BONUS_XP } } : {}),
        });
        if (won.length) track('duo_day_shared', { count: won.length });
      },

      setFriends: (friends) => set({ friends, friendCount: friends.filter((f) => !f.demo).length }),

      queueDuo: (duoId, day, word) => {
        const s = get();
        const old = s.duoQueue.find((q) => q.duoId === duoId && q.day === day);
        set({
          duoQueue: [...s.duoQueue.filter((q) => q !== old), { duoId, day, word: word ?? old?.word ?? null }],
          duos: s.duos.map((d) => (d.id === duoId && day === s.duosDay ? { ...d, meToday: true } : d)),
        });
      },

      // Un mot choisi pendant l'envoi reste dans la file : on ne retire que ce qui est vraiment parti.
      dropDuoQueue: (sent) => set({ duoQueue: get().duoQueue.filter((q) => !(q.duoId === sent.duoId && q.day === sent.day && q.word === sent.word)) }),

      markDuoNudged: (duoId) => {
        set({ duoNudge: { ...get().duoNudge, [duoId]: localDay() } });
        track('duo_nudged');
      },

      startDetox: (before) => {
        set({ detox: { start: localDay(), before, days: {}, after: null } });
        track('detox_started', { hours: Math.round(before / 60) });
      },

      noteDetox: (held) => {
        const d = get().detox;
        const today = localDay();
        if (!d || detoxOver(d, today)) return;
        set({ detox: { ...d, days: { ...d.days, [today]: held } } });
        track('detox_day', { held });
      },

      finishDetox: (after) => {
        const d = get().detox;
        if (!d) return;
        set({ detox: { ...d, after } });
        track('detox_finished', { days: DETOX_DAYS, better: after < d.before });
      },

      clearDetox: () => set({ detox: null }),

      dismissFreezeNotice: () => set({ lastFreezeUse: null }),
      setFriendCount: (n) => get().friendCount !== n && set({ friendCount: n }),
      answerReview: (week, useful) => {
        set({ reviewAnswers: { ...get().reviewAnswers, [week]: useful } });
        // Seule mesure de ressenti : oui ou non, sans texte libre.
        track('wellbeing_check', { useful, week });
      },
      markNotifOpened: (id) => {
        const n = get().notif;
        if (!n.opened.includes(id)) set({ notif: { ...n, opened: [...n.opened, id].slice(-40) } });
      },

      reset: () => set({ ...initial(), lang: get().lang }),
    }),
    {
      name: 'liberate-app',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated: _h, ...rest }) => rest,
      // Même si le stockage local est indisponible, l'appli démarre (avec un état neuf).
      // Les nouveaux réglages reçoivent leur valeur par défaut chez les personnes déjà inscrites.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return {
          ...current,
          ...p,
          // Les personnes inscrites avant le nouveau premier lancement n'ont rien à revoir.
          firstRun: p.firstRun
            ? { ...newFirstRun(), ...p.firstRun, draft: { ...emptyDraft(), ...p.firstRun.draft } }
            : p.onboarded
              ? finishedFirstRun()
              : current.firstRun,
          settings: {
            ...current.settings,
            ...(p.settings ?? {}),
            // Avant les minutes, le rappel n'avait qu'une heure.
            reminderAt: p.settings?.reminderAt ?? (p.settings?.reminderHour != null ? p.settings.reminderHour * 60 : current.settings.reminderAt),
          },
          notif: { ...current.notif, ...(p.notif ?? {}) },
          training: { ...current.training, ...(p.training ?? {}) },
          integrations: { ...current.integrations, ...(p.integrations ?? {}) },
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state?.settings) setHaptics(state.settings.haptics);
        useApp.setState({ hydrated: true });
      },
    },
  ),
);
