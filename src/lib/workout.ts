import type { Exercise, Session } from './organizer';
import type { Profile } from './types';
import { tr } from '@/i18n/tr';

/** « 8-10 » → 10, « 12 » → 12, « 45 s » → 45 (secondes, exercice tenu). Par défaut 10. */
export const targetReps = (e: Exercise) => {
  const nums = (e.reps ?? '').match(/\d+/g)?.map(Number) ?? [];
  return nums.length ? Math.max(...nums) : 10;
};

/** Exercice tenu dans le temps (gainage, chaise…) plutôt qu'en répétitions. */
export const isTimed = (e: Exercise) => /\d\s*(s|sec|secondes?|min)\b/i.test(e.reps ?? '');

/** Volume soulevé : somme charge × répétitions. */
export const volumeOf = (log: { kg: number; reps: number }[]) => log.reduce((a, s) => a + s.kg * s.reps, 0);

/** Séance par défaut quand aucun programme n'a été importé : un full body adapté au niveau. */
export function defaultSession(p: Profile): Session {
  const debutant = p.salle.niveau !== 'Confirmé' && p.salle.niveau !== 'Intermédiaire';
  const sets = debutant ? 3 : 4;
  return {
    name: tr('Full body'),
    day: null,
    exercises: [
      { name: tr('Squat'), sets, reps: '10', restSec: 90 },
      { name: tr('Développé couché'), sets, reps: '10', restSec: 90 },
      { name: tr('Rowing haltère'), sets, reps: '12', restSec: 75 },
      { name: tr('Fentes marchées'), sets: 3, reps: '10', restSec: 75 },
      { name: tr('Gainage'), sets: 3, reps: tr('45 s'), restSec: 45 },
    ],
  };
}
