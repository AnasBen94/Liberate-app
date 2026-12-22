import { useMemo } from 'react';

import { weekPlan, weekdayOf } from '@/lib/organizer';
import { questsFor } from '@/lib/quests';
import { useApp } from '@/store/app';

/** Quêtes et séance du jour, partagées entre Aujourd'hui, le détail d'une quête et la séance guidée. */
export function useToday() {
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const irlPlans = useApp((s) => s.irlPlans);
  const program = useApp((s) => s.program);
  const timetable = useApp((s) => s.timetable);
  const day = useApp((s) => s.day);
  const duos = useApp((s) => s.duos);

  const quests = useMemo(
    () => (plan ? questsFor(profile, plan, irlPlans.filter((pl) => pl.day === day), { program, timetable, duos }) : []),
    [profile, plan, irlPlans, day, program, timetable, duos],
  );
  const session = useMemo(() => {
    if (!plan || (!program && !timetable)) return null;
    return weekPlan({ program, timetable, seances: plan.seances }).find((w) => w.day === weekdayOf())?.session ?? null;
  }, [plan, program, timetable]);

  return { quests, session };
}

export { defaultSession } from '@/lib/workout';
