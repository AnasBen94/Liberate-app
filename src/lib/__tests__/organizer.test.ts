import { describe, expect, it } from 'vitest';

import { SAMPLE_PROGRAM, SAMPLE_TIMETABLE, freeSlot, parseImport, toMinutes, toWeekday, weekPlan, weekdayOf, type Block } from '../organizer';

const at = '2026-12-07T00:00:00.000Z';
const program = { ...SAMPLE_PROGRAM, importedAt: at };
const timetable = { ...SAMPLE_TIMETABLE, importedAt: at };

describe('lecture des documents', () => {
  it('comprend les jours et les heures écrits de plusieurs façons', () => {
    expect(toWeekday('Lun.')).toBe('lundi');
    expect(toWeekday('Wednesday')).toBe('mercredi');
    expect(toMinutes('8h30')).toBe(510);
    expect(toMinutes('14 h 15')).toBe(855);
    expect(toMinutes('08:00')).toBe(480);
    expect(toMinutes('25:00')).toBeNull();
  });

  it("nettoie un programme lu par l'IA", () => {
    const r = parseImport(
      { title: 'PPL', sessions: [{ name: 'Push', day: 'Lundi', exercises: [{ name: 'Développé couché', sets: '4', reps: 8, rest: 120 }, { name: '' }] }, { name: 'Vide', exercises: [] }] },
      'programme',
    );
    if (r.kind !== 'programme') throw new Error();
    expect(r.program.sessions).toHaveLength(1);
    expect(r.program.sessions[0]).toMatchObject({ name: 'Push', day: 'lundi' });
    expect(r.program.sessions[0].exercises[0]).toEqual({ name: 'Développé couché', sets: 4, reps: '8', restSec: 120 });
  });

  it('nettoie un emploi du temps et écarte les créneaux incohérents', () => {
    const r = parseImport({ blocks: [{ day: 'mardi', start: '8h', end: '10h', label: 'Maths' }, { day: 'mardi', start: '12h', end: '11h' }, { day: 'x', start: '8h', end: '9h' }] }, 'emploi-du-temps');
    if (r.kind !== 'emploi-du-temps') throw new Error();
    expect(r.timetable.blocks).toEqual([{ day: 'mardi', start: 480, end: 600, label: 'Maths' }]);
  });

  it('signale un document illisible ou vide', () => {
    expect(() => parseImport({ error: 'illisible' }, 'programme')).toThrow(/lire ce document/);
    expect(() => parseImport({ blocks: [] }, 'emploi-du-temps')).toThrow(/aucun créneau/);
  });
});

describe('organisation de la semaine', () => {
  it('trouve un créneau le soir après les cours, trajet compris', () => {
    const blocks: Block[] = [{ day: 'lundi', start: 9 * 60, end: 17 * 60 + 30, label: 'Cours' }];
    expect(freeSlot(blocks, 'lundi')).toBe(18 * 60);
    expect(freeSlot([{ day: 'lundi', start: 9 * 60, end: 19 * 60, label: 'Travail' }], 'lundi')).toBe(19 * 60 + 30);
    expect(freeSlot([], 'samedi')).toBe(10 * 60);
  });

  it("renvoie null quand la journée est pleine", () => {
    expect(freeSlot([{ day: 'mardi', start: 7 * 60, end: 21 * 60, label: 'Garde' }], 'mardi')).toBeNull();
  });

  it('répartit 3 séances sans jours consécutifs et en alternant A, B, C', () => {
    const week = weekPlan({ program, timetable, seances: 3 });
    const days = week.filter((w) => w.session);
    expect(days).toHaveLength(3);
    const idx = days.map((w) => week.indexOf(w));
    for (let i = 1; i < idx.length; i++) expect(idx[i] - idx[i - 1]).toBeGreaterThan(1);
    expect(days.map((w) => w.session!.name)).toEqual(program.sessions.map((s) => s.name));
    for (const w of days) {
      for (const b of w.blocks) {
        const s = w.session!.at;
        expect(s + 75 <= b.start - 30 || s >= b.end + 30).toBe(true);
      }
    }
  });

  it('respecte les jours imposés par le programme', () => {
    const fixed = { ...program, sessions: [{ ...program.sessions[0], day: 'mardi' as const }] };
    const week = weekPlan({ program: fixed, timetable, seances: 1 });
    expect(week.find((w) => w.day === 'mardi')!.session!.name).toBe(program.sessions[0].name);
    expect(week.find((w) => w.day === 'mardi')!.session!.at).toBe(18 * 60);
  });

  it('donne le bon jour de la semaine', () => {
    expect(weekdayOf(new Date(2026, 11, 7))).toBe('lundi');
    expect(weekdayOf(new Date(2026, 11, 13))).toBe('dimanche');
  });
});

import { localCoach } from '../coachLocal';
import { buildPlan } from '../plan';
import { emptyProfile } from '../profile';
import { questsFor } from '../quests';

describe('coach et quêtes avec documents', () => {
  const ctx = { prenom: 'Sam', goals: [], activites: [], quetesDuJour: [] };
  const docs = { program, timetable, seances: 3 };

  it('oriente vers le 3114 en cas de détresse', () => {
    expect(localCoach("j'ai plus envie de vivre", ctx, docs)).toContain('3114');
  });

  it('organise la semaine à la demande', () => {
    const r = localCoach('organise ma semaine', ctx, docs);
    expect(r).toContain('Lundi');
    expect(r).toMatch(/Séance [ABC]/);
  });

  it('remplace la quête salle par la séance du planning ou un jour de récupération', () => {
    const p = emptyProfile();
    p.goals = ['salle'];
    p.salle.nom = 'Basic-Fit Villejuif';
    const plan = buildPlan(p);
    const gym = questsFor(p, plan, [], { program, timetable }).find((q) => q.id === 'gym')!;
    expect(gym.title === 'Récupération active : 20 min de marche' || /^Séance [ABC]/.test(gym.title)).toBe(true);
  });
});
