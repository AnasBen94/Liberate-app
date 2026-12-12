import { describe, expect, it } from 'vitest';

import { DEFAULT_PREFS, outcomeOf, photoMinute, planNotifications, smartMinute, type NotifContext, type NotifPrefs } from '../notifs/engine';
import { applyStreak, refillFreezes, weekKey } from '../progression';
import { summarizeWeek } from '../../features/review/week';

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
    expect(sunday.find((p) => p.type === 'weekly')!.url).toBe('/bilan');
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

  it('gel en réserve : pas d’alerte de série, la série reste en vie', () => {
    const plan = planNotifications(prefs(), ctx({ freezes: 1 }));
    expect(plan.some((p) => p.type === 'saver')).toBe(false);
    // Dernière quête avant-hier : avec un gel, la série compte toujours.
    const p2 = planNotifications(prefs(), ctx({ freezes: 1, lastQuestDay: '2026-12-12', lastSent: { d_plan: '2026-12-13', d_name: '2026-12-13', d_small: '2026-12-13' } }));
    expect(p2[0].template).toBe('d_streak');
  });

  it('horaire temporaire : un autre moment jusqu’à la date choisie, sans alerte de série', () => {
    const plan = planNotifications(prefs({ tempAt: 21 * 60, tempUntil: '2026-12-15' }), ctx());
    expect(plan.filter((p) => p.day <= '2026-12-15' && p.type === 'daily').map((p) => hm(p.at))).toEqual(['14 21:00', '15 21:00']);
    expect(hm(plan.find((p) => p.day === '2026-12-16')!.at)).toBe('16 19:00');
    expect(plan.some((p) => p.type === 'saver' && p.day <= '2026-12-15')).toBe(false);
  });

  it('moment photo : seulement avec des amis, à une heure tirée du jour entre 12 h et 20 h', () => {
    expect(planNotifications(prefs({ photo: true }), ctx({ friends: 0 })).some((p) => p.type === 'photo')).toBe(false);
    const plan = planNotifications(prefs({ photo: true, at: 8 * 60 }), ctx({ friends: 2, lastQuestDay: '2026-12-14' }));
    const photos = plan.filter((p) => p.type === 'photo');
    expect(photos.length).toBeGreaterThan(3);
    for (const p of photos) {
      const d = new Date(p.at);
      const m = d.getHours() * 60 + d.getMinutes();
      expect(m >= 12 * 60 && m < 20 * 60).toBe(true);
      expect(p.url).toBe('/amis');
    }
    // Même heure pour tous les amis d'un même fuseau : elle ne dépend que du jour.
    expect(photoMinute('2026-12-15', { start: 22 * 60, end: 8 * 60 })).toBe(photoMinute('2026-12-15', { start: 23 * 60, end: 7 * 60 }));
  });
});

describe('gels de série', () => {
  it('rechargés une fois par semaine, 2 au plus, 2 par semaine pour les mineurs', () => {
    expect(weekKey('2026-12-14')).toBe('2026-12-14');
    expect(weekKey('2026-12-20')).toBe('2026-12-14');
    expect(refillFreezes(0, null, '2026-12-16', false)).toEqual({ stock: 1, week: '2026-12-14' });
    expect(refillFreezes(1, '2026-12-14', '2026-12-18', false)).toEqual({ stock: 1, week: '2026-12-14' });
    expect(refillFreezes(1, '2026-12-07', '2026-12-14', false)).toEqual({ stock: 2, week: '2026-12-14' });
    expect(refillFreezes(2, '2026-12-07', '2026-12-14', false).stock).toBe(2);
    expect(refillFreezes(0, '2026-12-07', '2026-12-14', true).stock).toBe(2);
  });

  it('couvrent les jours manqués s’il en reste assez', () => {
    expect(applyStreak(5, '2026-12-12', '2026-12-14', 1)).toEqual({ streak: 6, used: 1, frozen: ['2026-12-13'] });
    expect(applyStreak(5, '2026-12-11', '2026-12-14', 1)).toEqual({ streak: 1, used: 0, frozen: [] });
    expect(applyStreak(5, '2026-12-11', '2026-12-14', 2)).toEqual({ streak: 6, used: 2, frozen: ['2026-12-12', '2026-12-13'] });
    expect(applyStreak(5, '2026-12-13', '2026-12-14', 2)).toEqual({ streak: 6, used: 0, frozen: [] });
    expect(applyStreak(5, '2026-12-14', '2026-12-14', 2).used).toBe(0);
  });
});


describe('bilan de la semaine', () => {
  it('compte les quêtes du lundi au dimanche, par domaine, avec la semaine d’avant', () => {
    const log = { '2026-12-14': ['gym', 'sleep'], '2026-12-15': ['gym'], '2026-12-17': ['friend', 'irl'], '2026-12-10': ['gym'] };
    const w = summarizeWeek('2026-12-17', log, { '2026-12-14': 80, '2026-12-17': 60 }, ['2026-12-16']);
    expect(w.week).toBe('2026-12-14');
    expect(w.quests).toBe(5);
    expect(w.activeDays).toBe(3);
    expect(w.xp).toBe(140);
    expect(w.byDomain).toEqual({ corps: 3, esprit: 0, liens: 1, fun: 1 });
    expect(w.top).toEqual({ id: 'gym', count: 2 });
    expect(w.prevQuests).toBe(1);
    expect(w.weakest).toBe('esprit');
    expect(w.days.find((d) => d.day === '2026-12-16')!.frozen).toBe(true);
    expect(w.days.at(-1)!.future).toBe(true);
  });
});
