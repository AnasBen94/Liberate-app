// @ts-ignore : test lancé par Node (vitest), les types Node ne sont pas installés dans l'appli
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, Appearance: { getColorScheme: () => 'light', setColorScheme: () => {} }, AppState: { addEventListener: () => ({ remove() {} }) } }));
vi.mock('expo-file-system', () => ({ File: class { exists = false; textSync() { return ''; } write() {} create() {} delete() {} }, Paths: { document: '' } }));
vi.mock('@/lib/device', () => ({ setHaptics() {}, tap() {}, success() {}, warn() {} }));
vi.mock('@/lib/sync', () => ({ pushQuest: async () => {}, pushProfile: async () => {}, pushDocument: async () => {}, deleteDocument: async () => {} }));
vi.mock('@/lib/integrations/calendar', () => ({ addEvent: async () => null, removeEvent: async () => {} }));
vi.mock('@/lib/ai', () => ({ FREE_CHAT_PER_DAY: 5 }));
vi.mock('@/lib/analytics', () => ({ track() {} }));
vi.mock('@/lib/purchases', () => ({ paywallEnabled: false }));
vi.mock('@/i18n/tr', async (orig) => ({ ...(await orig<object>()), applyLang: async () => {} }));

const { DUO_BONUS_XP, DUO_QUEST_IDS, DUO_WORDS, duoStreak, nudgeOpen } = await import('@/lib/duo');
const { detoxDay, detoxHeld, detoxOver, detoxSaved, fmtLife, lifeMinutes, questMinutes, souvenir } = await import('@/lib/life');
const { localDay } = await import('@/lib/progression');
const { questsFor } = await import('@/lib/quests');
const { emptyProfile } = await import('@/lib/profile');
const { buildPlan } = await import('@/lib/plan');
const { useApp } = await import('@/store/app');

const duo = (o = {}) => ({ id: 'x', friendId: 'lea', quest: 'marche' as const, status: 'active' as const, mine: true, days: [] as string[], meToday: false, friendToday: false, word: null, ...o });

describe('série à deux', () => {
  // 2026-12-21 est un lundi.
  it('compte les jours réussis à deux, aujourd’hui ou hier', () => {
    expect(duoStreak([], '2026-12-22')).toBe(0);
    expect(duoStreak(['2026-12-22'], '2026-12-22')).toBe(1);
    expect(duoStreak(['2026-12-21'], '2026-12-22')).toBe(1);
    expect(duoStreak(['2026-12-22', '2026-12-23', '2026-12-24'], '2026-12-24')).toBe(3);
  });
  it('pardonne un jour manqué par semaine, sans le compter', () => {
    expect(duoStreak(['2026-12-21', '2026-12-22', '2026-12-24'], '2026-12-24')).toBe(3);
    // deux jours manqués la même semaine : la série repart
    expect(duoStreak(['2026-12-21', '2026-12-24'], '2026-12-24')).toBe(1);
    // un par semaine, à cheval sur deux semaines : ça tient
    expect(duoStreak(['2026-12-18', '2026-12-19', '2026-12-22'], '2026-12-22')).toBe(3);
  });
  it('s’éteint après une vraie absence, et ignore les jours futurs', () => {
    expect(duoStreak(['2026-12-01', '2026-12-02'], '2026-12-22')).toBe(0);
    expect(duoStreak(['2026-12-30'], '2026-12-22')).toBe(0);
  });
  it('n’encourage pas la nuit', () => {
    expect(nudgeOpen(new Date(2026, 11, 22, 7, 59))).toBe(false);
    expect(nudgeOpen(new Date(2026, 11, 22, 8, 0))).toBe(true);
    expect(nudgeOpen(new Date(2026, 11, 22, 22, 0))).toBe(false);
  });
  it('garde les mêmes quêtes et les mêmes mots que la base', () => {
    const sql = readFileSync(new URL('../../../supabase/migrations/20261222000000_duos.sql', import.meta.url), 'utf8');
    const list = (col: string) => [...sql.match(new RegExp(`${col} in \\(([^)]+)\\)`))![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(list('quest')).toEqual(DUO_QUEST_IDS);
    expect(list('word')).toEqual(Object.keys(DUO_WORDS));
  });
});

describe('quête à deux dans la journée', () => {
  beforeEach(() => {
    const profile = { ...emptyProfile(), prenom: 'Anas', age: 24, goals: ['amis' as const] };
    useApp.getState().reset();
    useApp.setState({ profile, plan: buildPlan(profile), duos: [duo({ friendToday: true }), duo({ id: 'attente', status: 'pending' })], duosDay: localDay() });
  });
  it('n’ajoute que les duos acceptés', () => {
    const s = useApp.getState();
    const ids = questsFor(s.profile, s.plan!, [], { duos: s.duos }).map((q) => q.id);
    expect(ids).toContain('duo-x');
    expect(ids).not.toContain('duo-attente');
  });
  it('fait avancer ma série, se note par activité, et part dans la file d’envoi', () => {
    const r = useApp.getState().completeQuest('duo-x');
    const s = useApp.getState();
    expect(r?.streakUp).toBe(true);
    expect(s.streak).toBe(1);
    expect(s.log[localDay()]).toEqual(['duo-marche']);
    expect(s.duoQueue).toEqual([{ duoId: 'x', day: localDay(), word: null }]);
    expect(s.duos[0].meToday).toBe(true);
    expect(useApp.getState().completeQuest('duo-x')).toBeNull();
  });
  it('donne le bonus à deux une seule fois par jour', () => {
    useApp.getState().completeQuest('duo-x');
    const before = useApp.getState().history[localDay()];
    const remote = [duo({ friendToday: true, meToday: true, days: [localDay()] })];
    useApp.getState().setDuos(remote, localDay());
    useApp.getState().setDuos(remote, localDay());
    expect(useApp.getState().history[localDay()]).toBe(before + DUO_BONUS_XP);
  });
  it('garde ma validation tant qu’elle n’est pas envoyée, et ne perd pas un mot choisi pendant l’envoi', () => {
    useApp.getState().completeQuest('duo-x');
    const sending = useApp.getState().duoQueue[0];
    useApp.getState().setDuos([duo()], localDay()); // le serveur ne le sait pas encore
    expect(useApp.getState().duos[0].meToday).toBe(true);
    useApp.getState().queueDuo('x', localDay(), 'bravo');
    useApp.getState().dropDuoQueue(sending);
    expect(useApp.getState().duoQueue).toEqual([{ duoId: 'x', day: localDay(), word: 'bravo' }]);
    // tout est parti, et une réponse en retard arrive : ma part reste faite
    useApp.getState().dropDuoQueue(useApp.getState().duoQueue[0]);
    useApp.getState().setDuos([duo()], localDay());
    expect(useApp.getState().duos[0].meToday).toBe(true);
  });
});

describe('temps rendu à la vraie vie', () => {
  const titleOf = (id: string) => ({ outing: 'Teste un endroit nouveau', mood: 'Comment tu te sens ?' })[id] ?? null;
  it('ne compte pas ce qui se fait sur le téléphone', () => {
    expect(questMinutes('meal')).toBe(0);
    expect(questMinutes('mood')).toBe(0);
    expect(questMinutes('duo-sans-tel')).toBe(60);
    const log = { '2026-12-22': ['gym', 'meal'], '2026-12-16': ['duo-marche'], '2026-12-15': ['gym'] };
    expect(lifeMinutes(log, '2026-12-22', 7)).toBe(75);
  });
  it('écrit des durées lisibles', () => {
    expect([45, 60, 95, 390].map(fmtLife)).toEqual(['45 min', '1 h', '1 h 30', '6 h 30']);
  });
  it('sort un souvenir vrai, ou rien', () => {
    expect(souvenir({}, '2026-12-22', 'outing', titleOf)).toBeNull();
    expect(souvenir({ '2026-12-22': ['outing'] }, '2026-12-22', 'outing', titleOf)).toContain('Teste un endroit nouveau');
    expect(souvenir({ '2026-12-15': ['mood'], '2026-12-22': ['inconnue'] }, '2026-12-22', 'inconnue', titleOf)).toContain('Comment tu te sens ?');
  });
});

describe('défi 14 jours', () => {
  it('compte les jours et le temps gagné, jamais en négatif', () => {
    expect(detoxDay({ start: '2026-12-22' }, '2026-12-22')).toBe(1);
    expect(detoxOver({ start: '2026-12-22' }, '2027-01-04')).toBe(false);
    expect(detoxOver({ start: '2026-12-22' }, '2027-01-05')).toBe(true);
    expect(detoxHeld({ days: { a: true, b: false, c: true } })).toBe(2);
    expect(detoxSaved({ before: 300, after: 210 })).toBe(90);
    expect(detoxSaved({ before: 300, after: 340 })).toBe(0);
    expect(detoxSaved({ before: 300, after: null })).toBe(0);
  });
});
