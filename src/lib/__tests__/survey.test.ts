import { describe, expect, it } from 'vitest';

import { emptyDraft, profileFromDraft } from '../firstRun';
import { emptyProfile, MAX_GOALS } from '../profile';
import { applySurvey, isSurveyPart, suggestGoals, SURVEY_PARTS } from '../survey';

describe('questionnaire du premier lancement', () => {
  it('a trois parties de trois questions, avec des réponses uniques', () => {
    expect(SURVEY_PARTS.map((p) => p.id)).toEqual(['health', 'social', 'focus']);
    for (const p of SURVEY_PARTS) {
      expect(p.questions).toHaveLength(3);
      for (const q of p.questions) expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
    }
    expect(isSurveyPart('social')).toBe(true);
    expect(isSurveyPart('goals')).toBe(false);
  });

  it('propose le temps d\'écran en premier quand il est élevé, et jamais plus de 3 objectifs', () => {
    const g = suggestGoals({ screen: ['6+'], improve: ['sleep', 'fit', 'food'], want: ['friends', 'out'] });
    expect(g[0]).toBe('ecran');
    expect(g.length).toBeLessThanOrEqual(MAX_GOALS);
    expect(new Set(g).size).toBe(g.length);
  });

  it('ne propose rien sans réponse', () => {
    expect(suggestGoals({})).toEqual([]);
  });

  it('règle les cibles du profil et garde les réponses', () => {
    const p = applySurvey(emptyProfile(), { move: ['5+'], sleep: ['<6'], friends: ['week'], screen: ['4-6'], want: ['out'] });
    expect(p.salle.seances).toBe(4);
    expect(p.sommeil.heures).toBe(7);
    expect(p.liens.amisParSemaine).toBe(2);
    expect(p.fun.ecranMaxH).toBe(4);
    expect(p.fun.sortiesParSemaine).toBe(2);
    expect(p.survey?.move).toEqual(['5+']);
  });

  it('laisse le profil tel quel quand on passe le questionnaire', () => {
    const base = emptyProfile();
    expect(applySurvey(base, {})).toBe(base);
    const p = profileFromDraft({ ...emptyDraft(), survey: { sleep: ['8+'] } }, base);
    expect(p.sommeil.heures).toBe(8);
    expect(p.salle.seances).toBe(base.salle.seances);
  });
});
