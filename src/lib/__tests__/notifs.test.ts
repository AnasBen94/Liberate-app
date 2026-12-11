import { describe, expect, it } from 'vitest';

import { DEFAULT_PREFS, outcomeOf, planNotifications, smartMinute, type NotifContext, type NotifPrefs } from '../notifs/engine';

// Lundi 14 décembre 2026, 10 h (heure locale), quel que soit le fuseau de la machine de test.
const NOW = new Date(2026, 11, 14, 10, 0);
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const hm = (t: number) => {
  const d = new Date(t);
  return `${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const prefs = (p: Partial<NotifPrefs> = {}): NotifPrefs => ({ ...DEFAULT_PREFS, enabled: true, smartTime: false, ...p });
const ctx = (c: Partial<NotifContext> = {}): NotifContext => ({
  now: NOW,
  minor: false,
  prenom: 'Anas',
  streak: 5,
  lastQuestDay: '2026-12-13',
  nextQuest: 'Séance de sport',
  questCount: 4,
  questTimes: [],
  lastSent: {},
  saverMutedUntil: null,
  ...c,
});

describe('rappels', () => {
  it('ne prévoit rien sans accord', () => {
    expect(planNotifications(prefs({ enabled: false }), ctx())).toEqual([]);
  });

  it('adulte, série en jeu : rappel à 19 h et alerte de série le soir, puis reprise douce et pause au 7e jour', () => {
    const plan = planNotifications(prefs(), ctx());
    const today = plan.filter((p) => p.day === '2026-12-14');
    expect(today.map((p) => [p.type, hm(p.at)])).toEqual([
      ['daily', '14 19:00'],
      ['saver', '14 21:00'],
    ]);
    // Demain, la série est déjà perdue si rien n'est fait aujourd'hui : pas d'alerte de série.
    expect(plan.filter((p) => p.day === '2026-12-15').map((p) => p.type)).toEqual(['daily']);
    expect(plan.filter((p) => p.type === 'comeback').map((p) => p.day)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
    const last = plan.at(-1)!;
    expect([last.type, last.day]).toEqual(['pause', '2026-12-21']);
    // Plafond : jamais plus de 2 messages par jour, toujours 2 h d'écart.
    const byDay = new Map<string, number[]>();
    for (const p of plan) byDay.set(p.day, [...(byDay.get(p.day) ?? []), p.at]);
    for (const times of byDay.values()) {
      expect(times.length).toBeLessThanOrEqual(2);
      if (times.length === 2) expect(Math.abs(times[1] - times[0])).toBeGreaterThanOrEqual(2 * 3600000);
    }
  });

  it('dimanche : le bilan passe, à une heure éloignée du rappel', () => {
    const plan = planNotifications(prefs(), ctx());
    const sunday = plan.filter((p) => p.day === '2026-12-20');
    expect(sunday.map((p) => [p.type, hm(p.at)])).toEqual([
      ['weekly', '20 11:00'],
      ['comeback', '20 19:00'],
    ]);
    expect(sunday.find((p) => p.type === 'weekly')!.url).toBe('/progres');
  });

  it('quête déjà faite : rien aujourd’hui, rappel de série demain et alerte demain soir', () => {
    const plan = planNotifications(prefs(), ctx({ lastQuestDay: '2026-12-14', streak: 6 }));
    expect(plan.some((p) => p.day === '2026-12-14')).toBe(false);
    const tomorrow = plan.filter((p) => p.day === '2026-12-15');
    expect(tomorrow.map((p) => p.type)).toEqual(['daily', 'saver']);
    expect(tomorrow.find((p) => p.type === 'saver')!.vars.streak).toBe(6);
  });

  it('mineur : un seul message par jour, jamais après 22 h, ni alerte de série ni bilan', () => {
    const plan = planNotifications(prefs({ at: 23 * 60 }), ctx({ minor: true }));
    expect(plan.every((p) => p.type !== 'saver' && p.type !== 'weekly')).toBe(true);
    for (const p of plan) {
      const d = new Date(p.at);
      const m = d.getHours() * 60 + d.getMinutes();
      expect(m >= 8 * 60 && m < 22 * 60).toBe(true);
    }
    expect(hm(plan[0].at)).toBe('14 21:30');
    expect(new Set(plan.map((p) => p.day)).size).toBe(plan.length);
  });

  it('mode calme : un message par jour, textes neutres seulement', () => {
    const plan = planNotifications(prefs({ calm: true }), ctx());
    expect(plan.every((p) => p.type !== 'saver' && p.type !== 'weekly')).toBe(true);
    expect(plan.every((p) => ['d_plan', 'd_small', 'c_soft', 'c_days', 'p_pause'].includes(p.template))).toBe(true);
    expect(new Set(plan.map((p) => p.day)).size).toBe(plan.length);
  });

  it('pause : rien pendant la pause, reprise le lendemain avec un rappel normal', () => {
    const plan = planNotifications(prefs({ pausedUntil: '2026-12-16' }), ctx());
    expect(plan[0].day).toBe('2026-12-17');
    expect(plan[0].type).toBe('daily');
    expect(plan.some((p) => p.template === 'c_days')).toBe(false);
    expect(plan.at(-1)!.type).toBe('pause');
  });

  it('les textes tournent : jamais le même deux jours de suite quand il y a le choix', () => {
    const plan = planNotifications(prefs(), ctx({ lastQuestDay: '2026-12-14', lastSent: { d_streak: '2026-12-13' } }));
    const reminders = plan.filter((p) => p.type === 'daily' || p.type === 'comeback');
    for (let i = 1; i < reminders.length; i++) expect(reminders[i].template).not.toBe(reminders[i - 1].template);
    expect(reminders[0].template).not.toBe('d_streak');
  });

  it('heure intelligente : 30 min avant l’heure habituelle des quêtes, dès 3 jours de données', () => {
    const times = [at(10, 7, 40), at(11, 7, 50), at(12, 8, 10), at(12, 18, 0)];
    expect(smartMinute(times.slice(0, 2), NOW)).toBeNull();
    expect(smartMinute(times, NOW)).toBe(7 * 60 + 20);
    const plan = planNotifications(prefs({ smartTime: true }), ctx({ questTimes: times, lastQuestDay: '2026-12-14' }));
    expect(hm(plan[0].at)).toBe('15 07:20');
  });

  it('heure dans le silence : avancée avant le coucher, ou repoussée après le réveil', () => {
    expect(hm(planNotifications(prefs({ at: 23 * 60 + 30 }), ctx())[0].at)).toBe('14 22:00');
    expect(hm(planNotifications(prefs({ at: 6 * 60 }), ctx({ lastQuestDay: '2026-12-14' }))[0].at)).toBe('15 07:15');
  });

  it('alerte de série coupée quand elle est ignorée', () => {
    const plan = planNotifications(prefs(), ctx({ saverMutedUntil: '2026-12-28' }));
    expect(plan.some((p) => p.type === 'saver')).toBe(false);
  });

  it('mesure : quête validée dans les 2 heures', () => {
    expect(outcomeOf({ at: at(14, 19) }, [at(14, 20, 30)], false)).toEqual({ opened: false, converted: true });
    expect(outcomeOf({ at: at(14, 19) }, [at(14, 21, 30)], true)).toEqual({ opened: true, converted: false });
  });
});
