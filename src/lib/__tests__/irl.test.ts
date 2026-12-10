import { describe, expect, it } from 'vitest';

import { FRIENDS, popularWithFriends, posterLabel, recommend, sampleEvents, searchEvents, irlCheckInOpen, slugify, venuesFrom } from '../irl';
import { buildPlan } from '../plan';
import { emptyProfile } from '../profile';
import { questsFor } from '../quests';


import { currentWeek, habitStats, lastDays, nextMilestone } from '../streaks';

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

describe('lieux, affiches et recommandations', () => {
  it('donne un identifiant stable aux lieux', () => {
    expect(slugify('Atelier d’artisan')).toBe('atelier-d-artisan');
    expect(events.every((e) => e.venueId === slugify(e.venue))).toBe(true);
  });

  it('regroupe les événements par lieu, triés dans le temps', () => {
    const venues = venuesFrom(events, '2026-12-07');
    expect(venues.length).toBe(new Set(events.map((e) => e.venueId)).size);
    for (const v of venues) {
      expect(v.events.every((e) => e.venueId === v.id)).toBe(true);
      const keys = v.events.map((e) => `${e.day}-${String(e.start).padStart(4, '0')}`);
      expect([...keys].sort()).toEqual(keys);
    }
    expect(venuesFrom(events, '2026-12-14')).toEqual([]);
  });

  it('écrit l’affiche à partir du tag ou du titre', () => {
    expect(posterLabel({ title: 'Footing collectif de 5 km', tag: '5 KM' })).toBe('5 KM');
    expect(posterLabel({ title: 'Soirée jeux de société' })).toBe('SOIRÉE JEUX');
    expect(posterLabel({ title: 'Atelier de l’argile' })).toBe('ATELIER L’ARGILE');
  });

  it('recommande d’abord ce qui t’intéresse, sans tes plans', () => {
    const pick = events[5];
    const r = recommend(events, [pick.id], [events[0].id], '2026-12-07');
    expect(r[0].id).toBe(pick.id);
    expect(r.some((e) => e.id === events[0].id)).toBe(false);
  });

  it('classe les sorties par nombre d’amis intéressés', () => {
    const r = popularWithFriends(events, '2026-12-07');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((e, i) => i === 0 || r[i - 1].friendsInterested.length >= e.friendsInterested.length)).toBe(true);
  });
});

describe('check-in IRL', () => {
  it('ouvre 30 minutes avant', () => {
    expect(irlCheckInOpen(20 * 60, new Date(2026, 11, 7, 19, 29))).toBe(false);
    expect(irlCheckInOpen(20 * 60, new Date(2026, 11, 7, 19, 30))).toBe(true);
  });
});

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
