import { describe, expect, it } from 'vitest';

import { FIRST_RUN_VERSION, emptyDraft, firstSteps, newFirstRun, profileFromDraft, resumeStep } from '../firstRun';
import { buildPlan } from '../plan';
import { emptyProfile } from '../profile';
import { questsFor } from '../quests';

describe('premier lancement', () => {
  it('ne demande les mesures que pour l’objectif « mieux manger »', () => {
    const d = { ...emptyDraft(), goals: ['salle' as const] };
    expect(firstSteps(d, { accounts: false })).toEqual(['welcome', 'demo', 'health', 'social', 'focus', 'goals', 'name', 'birth', 'preview', 'moment']);
    expect(firstSteps({ ...d, goals: ['nutri'] }, { accounts: false })).toContain('body');
  });

  it('ne propose le compte que si les comptes sont actifs et pas déjà connectés', () => {
    expect(firstSteps(emptyDraft(), { accounts: true }).slice(-2)).toEqual(['account', 'code']);
    expect(firstSteps({ ...emptyDraft(), userId: 'u1' }, { accounts: true })).not.toContain('account');
  });

  it('reprend là où la personne s’était arrêtée', () => {
    const run = { ...newFirstRun(), step: 'birth' as const };
    expect(resumeStep(run, { accounts: false })).toBe('birth');
    expect(resumeStep({ ...run, step: 'body' }, { accounts: false })).toBe('welcome'); // plus dans le parcours
    expect(resumeStep({ ...run, version: FIRST_RUN_VERSION - 1 }, { accounts: false })).toBe('welcome');
    expect(resumeStep({ ...run, step: 'signin' }, { accounts: false })).toBe('welcome');
  });

  it('construit le profil : âge tiré de la date de naissance, consentement daté', () => {
    const now = new Date(2026, 11, 11);
    const d = { ...emptyDraft(), prenom: ' Anas ', naissance: '2000-05-20', goals: ['salle' as const, 'nutri' as const], cgu: true, tailleCm: 178, poidsKg: 75 };
    const p = profileFromDraft(d, emptyProfile(), now);
    expect(p.prenom).toBe('Anas');
    expect(p.age).toBe(26);
    expect(p.naissance).toBe('2000-05-20');
    expect(p.nutrition.tailleCm).toBe(178);
    expect(p.consent).toEqual({ cgu: true, sante: false, date: now.toISOString() });
  });

  it('donne des quêtes pour chaque objectif choisi', () => {
    const p = profileFromDraft({ ...emptyDraft(), goals: ['salle', 'amis'], naissance: '1999-01-01' }, emptyProfile());
    const ids = questsFor(p, buildPlan(p)).map((q) => q.id);
    expect(ids).toEqual(expect.arrayContaining(['gym', 'friend']));
  });
});
