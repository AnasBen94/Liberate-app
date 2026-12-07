import { useMemo } from 'react';

import { buildSession, recommendedSplit, splitById } from '@/lib/exercises';
import { useApp } from '@/store/app';

/** Split choisi (ou conseillé) et séance d'un jour donné, avec le matériel et le niveau de la personne. */
export function useTraining(dayIndex?: number) {
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const training = useApp((s) => s.training);
  const recommended = recommendedSplit(plan?.seances ?? profile.salle.seances ?? 3, profile.salle.niveau);
  const split = splitById(training.splitId ?? undefined) ?? recommended;
  const index = dayIndex ?? training.next % split.days.length;
  const opts = useMemo(() => ({ materiel: profile.salle.materiel, niveau: profile.salle.niveau, swaps: training.swaps }), [profile.salle.materiel, profile.salle.niveau, training.swaps]);
  const session = useMemo(() => buildSession(split, index, opts), [split, index, opts]);
  const week = useMemo(() => split.days.map((_, i) => buildSession(split, i, opts)), [split, opts]);
  return { split, recommended, session, week, next: training.next % split.days.length, opts };
}
