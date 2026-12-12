import { questDomain } from '@/features/welcome/content';
import { daysBetween, weekKey } from '@/lib/progression';
import type { DomainId } from '@/theme';

const plus = (day: string, n: number) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

export interface WeekSummary {
  week: string;
  days: { day: string; count: number; frozen: boolean; future: boolean }[];
  quests: number;
  activeDays: number;
  xp: number;
  byDomain: Record<DomainId, number>;
  /** Quête la plus faite de la semaine. */
  top: { id: string; count: number } | null;
  /** Même mesure la semaine d'avant. */
  prevQuests: number;
  /** Domaine le moins travaillé, pour suggérer la semaine prochaine. */
  weakest: DomainId;
}

/** Bilan d'une semaine (du lundi au dimanche) à partir du journal des quêtes. */
export function summarizeWeek(today: string, log: Record<string, string[]>, history: Record<string, number>, frozenDays: string[], offset = 0): WeekSummary {
  const week = plus(weekKey(today), -7 * offset);
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = plus(week, i);
    return { day, count: log[day]?.length ?? 0, frozen: frozenDays.includes(day), future: daysBetween(today, day) > 0 };
  });
  const byDomain: Record<DomainId, number> = { corps: 0, esprit: 0, liens: 0, fun: 0 };
  const counts = new Map<string, number>();
  for (const d of days) {
    for (const id of log[d.day] ?? []) {
      const dom = questDomain(id);
      if (dom) byDomain[dom] += 1;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).at(0);
  const prevWeek = plus(week, -7);
  const prevQuests = Array.from({ length: 7 }, (_, i) => log[plus(prevWeek, i)]?.length ?? 0).reduce((a, b) => a + b, 0);
  const weakest = (Object.keys(byDomain) as DomainId[]).sort((a, b) => byDomain[a] - byDomain[b]).at(0)!;
  return {
    week,
    days,
    quests: days.reduce((a, d) => a + d.count, 0),
    activeDays: days.filter((d) => d.count > 0).length,
    xp: days.reduce((a, d) => a + (history[d.day] ?? 0), 0),
    byDomain,
    top: top ? { id: top[0], count: top[1] } : null,
    prevQuests,
    weakest,
  };
}
