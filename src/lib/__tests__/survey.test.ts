import { describe, expect, it } from 'vitest';

import { emptyDraft, profileFromDraft } from '../firstRun';
import { emptyProfile, MAX_GOALS } from '../profile';
import { applySurvey, isSurveyPart, partFlow, suggestGoals, SURVEY_PARTS, voletsKey } from '../survey';

describe('questionnaire du premier lancement', () => {
  it('a trois parties faites de mini-volets, avec des identifiants uniques', () => {
    expect(SURVEY_PARTS.map((p) => p.id)).toEqual(['health', 'social', 'focus']);
    expect(SURVEY_PARTS[0].volets.map((v) => v.id)).toEqual(['sommeil', 'alimentation', 'activite', 'hydratation', 'energie']);
    const qids = SURVEY_PARTS.flatMap((p) => p.volets.flatMap((v) => v.questions.map((q) => q.id)));
    expect(new Set(qids).size).toBe(qids.length);
    for (const p of SURVEY_PARTS) for (const v of p.volets) for (const q of v.questions) expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
    expect(isSurveyPart('social')).toBe(true);
    expect(isSurveyPart('goals')).toBe(false);
  });

  it('ne pose que les questions des volets choisis, dans l\'ordre', () => {
    expect(partFlow('health', {})).toEqual([]);
    const flow = partFlow('health', { [voletsKey('health')]: ['alimentation', 'sommeil'] });
    expect(flow.map((f) => f.volet.id)).toEqual(['sommeil', 'sommeil', 'sommeil', 'alimentation', 'alimentation', 'alimentation']);
  });

  it('propose le temps d\'écran en premier quand il est élevé, et jamais plus de 3 objectifs', () => {
    const g = suggestGoals({
      [voletsKey('health')]: ['sommeil', 'alimentation', 'activite'],
      [voletsKey('social')]: ['amis'],
      [voletsKey('focus')]: ['ecran'],
      screen: ['6+'],
    });
    expect(g[0]).toBe('ecran');
    expect(g).toHaveLength(MAX_GOALS);
    expect(new Set(g).size).toBe(g.length);
  });

  it('ne propose rien sans réponse', () => {
    expect(suggestGoals({})).toEqual([]);
  });

  it('règle les cibles du profil et garde les réponses', () => {
    const p = applySurvey(emptyProfile(), { move: ['5+'], level: ['confirme'], sleep: ['<6'], wake: ['6-7'], foodGoal: ['muscle'], friends: ['week'], screen: ['4-6'], outings: ['1'], focusLen: ['25-45'], sports: ['run', 'swim'] });
    expect(p.salle.seances).toBe(4);
    expect(p.salle.niveau).toBe('Confirmé');
    expect(p.sommeil).toEqual({ lever: 390, heures: 7 });
    expect(p.nutrition.but).toBe('muscle');
    expect(p.liens.amisParSemaine).toBe(2);
    expect(p.fun).toEqual({ sortiesParSemaine: 2, ecranMaxH: 4 });
    expect(p.apprentissage.minutes).toBe(30);
    expect(p.activites).toEqual(['Course', 'Natation']);
    expect(p.survey?.move).toEqual(['5+']);
  });

  it('laisse le profil tel quel quand on passe le questionnaire', () => {
    const base = emptyProfile();
    expect(applySurvey(base, {})).toBe(base);
    const p = profileFromDraft({ ...emptyDraft(), survey: { sleep: ['8+'] } }, base);
    expect(p.sommeil.heures).toBe(8);
    expect(p.salle).toEqual(base.salle);
  });
});
