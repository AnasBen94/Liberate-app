import { describe, expect, it } from 'vitest';

import { FRIENDS, sampleEvents, searchEvents } from '../irl';
import { buildPlan } from '../plan';
import { emptyProfile } from '../profile';
import { questsFor } from '../quests';

const events = sampleEvents(new Date(2026, 11, 7));

describe('sorties IRL', () => {
  it('génère 7 jours d’événements triés', () => {
    expect(new Set(events.map((e) => e.day)).size).toBe(7);
    expect(events[0].day).toBe('2026-12-07');
  });

  it('comprend « gratuit ce soir »', () => {
    const r = searchEvents(events, 'gratuit ce soir');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((e) => e.priceEur === 0 && e.start >= 18 * 60)).toBe(true);
  });

  it('filtre par catégorie et par ami', () => {
    const r = searchEvents(events, 'sport avec Karim');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((e) => e.category === 'sport' && e.friendsInterested.includes('Karim'))).toBe(true);
    expect(FRIENDS).toContain('Karim');
  });

  it('cherche dans le texte, sans tenir compte des accents', () => {
    expect(searchEvents(events, 'ceramique').every((e) => e.title.includes('céramique'))).toBe(true);
  });

  it('transforme un plan du jour en quête IRL en tête de liste', () => {
    const p = emptyProfile();
    p.goals = ['salle'];
    const qs = questsFor(p, buildPlan(p), [{ id: 'abc', title: 'Blind test', venue: 'Bar', day: '2026-12-07', time: 20 * 60, friends: ['Karim'], checkedIn: false }]);
    expect(qs[0].id).toBe('irl-abc');
    expect(qs[0].detail).toContain('avec Karim');
    expect(qs[0].xp).toBe(60);
  });
});

import { irlCheckInOpen } from '../irl';

describe('check-in IRL', () => {
  it('ouvre 30 minutes avant', () => {
    expect(irlCheckInOpen(20 * 60, new Date(2026, 11, 7, 19, 29))).toBe(false);
    expect(irlCheckInOpen(20 * 60, new Date(2026, 11, 7, 19, 30))).toBe(true);
  });
});

import { currentWeek, habitStats, lastDays, nextMilestone } from '../streaks';

describe('séries', () => {
  const now = new Date(2026, 11, 9); // mercredi
  it('donne la semaine du lundi au dimanche', () => {
    const w = currentWeek(now);
    expect(w[0]).toMatchObject({ label: 'Lun', day: '2026-12-07', isFuture: false });
    expect(w[2].isToday).toBe(true);
    expect(w[6]).toMatchObject({ label: 'Dim', day: '2026-12-13', isFuture: true });
  });
  it('compte la série d’une habitude, même si aujourd’hui n’est pas encore fait', () => {
    const log = { '2026-12-06': ['gym'], '2026-12-07': ['gym', 'meal'], '2026-12-08': ['gym'] };
    const s = habitStats(log, 'gym', 60, now);
    expect(s).toMatchObject({ streak: 3, doneDays: 3, doneToday: false });
    expect(s.grid).toHaveLength(35);
    expect(habitStats({ ...log, '2026-12-09': ['gym'] }, 'gym', 60, now).streak).toBe(4);
  });
  it('donne le prochain palier', () => {
    expect(nextMilestone(0)).toBe(3);
    expect(nextMilestone(5)).toBe(7);
    expect(lastDays(3, now)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
  });
});
