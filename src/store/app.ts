import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { track } from '@/lib/analytics';
import { irlCheckInOpen, type IrlEvent, type Plan as IrlPlan } from '@/lib/irl';
import { buildPlan } from '@/lib/plan';
import { emptyProfile, fmtTime } from '@/lib/profile';
import { addXp, localDay, nextStreak, openChest, type BadgeId, type ChestResult } from '@/lib/progression';
import { questsFor } from '@/lib/quests';
import { pushProfile, pushQuest } from '@/lib/sync';
import type { Meal, Plan, Profile, Quest } from '@/lib/types';

export interface QuestOutcome {
  quest: Quest;
  chest: ChestResult;
  gained: number;
  leveledUp: boolean;
  level: number;
}

interface AppState {
  hydrated: boolean;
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
  // sorties IRL
  interested: string[];
  irlPlans: IrlPlan[];

  setHydrated: () => void;
  completeOnboarding: (p: Profile, plan: Plan, userId: string | null, coach: string) => void;
  updateProfile: (p: Profile) => void;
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
  reset: () => void;
}

const initial = () => ({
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
  interested: [] as string[],
  irlPlans: [] as IrlPlan[],
});

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      ...initial(),

      setHydrated: () => set({ hydrated: true }),

      completeOnboarding: (profile, plan, userId, coach) => {
        set({ profile, plan, userId, coach, onboarded: true, day: localDay(), done: [] });
        track('onboarding_completed', { goals: profile.goals, sante: profile.consent.sante });
        if (userId) void pushProfile(userId, profile, plan);
      },

      updateProfile: (profile) => {
        const plan = buildPlan(profile);
        set({ profile, plan, coach: `C'est noté, ${profile.prenom}. Tes quêtes et ton plan sont à jour.` });
        const { userId } = get();
        if (userId) void pushProfile(userId, profile, plan);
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

      rollDay: () => {
        const today = localDay();
        if (get().day !== today) set({ day: today, done: [], meals: [] });
      },

      completeQuest: (questId) => {
        get().rollDay();
        const s = get();
        if (s.done.includes(questId) || !s.plan) return null;
        const quest = questsFor(s.profile, s.plan, s.todayPlans()).find((q) => q.id === questId);
        if (!quest) return null;
        // Une sortie IRL se valide sur place : pas avant 30 minutes avant l'heure prévue.
        const irl = s.irlPlans.find((pl) => `irl-${pl.id}` === questId);
        if (irl && !irlCheckInOpen(irl.time)) {
          set({ coach: `Rendez-vous à ${fmtTime(irl.time)} pour « ${irl.title} ». Tu pourras valider sur place à partir de ${fmtTime(irl.time - 30)}.` });
          return null;
        }
        const chest = openChest(s.badges, s.firstChest);
        const gained = quest.xp + chest.bonusXp;
        const lv = addXp({ xp: s.xp, level: s.level }, gained);
        const badges = chest.badge && !s.badges.includes(chest.badge) ? [...s.badges, chest.badge] : s.badges;
        const today = s.day;
        const streak = nextStreak(s.streak, s.lastQuestDay, today);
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
        });
        track('quest_completed', { quest: questId, tier: chest.tier });
        if (lv.leveledUp) track('level_up', { level: lv.level });
        if (s.userId) void pushQuest(s.userId, today, questId, gained, { xp: lv.xp, level: lv.level, streak, badges });
        return { quest, chest, gained, leveledUp: lv.leveledUp, level: lv.level };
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
        return plan;
      },

      removeIrlPlan: (id) => set({ irlPlans: get().irlPlans.filter((x) => x.id !== id) }),

      todayPlans: () => get().irlPlans.filter((pl) => pl.day === get().day),

      reset: () => set({ ...initial() }),
    }),
    {
      name: 'liberate-app',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated: _h, ...rest }) => rest,
      // Même si le stockage local est indisponible, l'appli démarre (avec un état neuf).
      onRehydrateStorage: () => () => {
        useApp.setState({ hydrated: true });
      },
    },
  ),
);
