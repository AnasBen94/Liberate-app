import type { SleepEntry } from '@/lib/trackers';

/** Un morceau de nuit lu dans Santé ou Health Connect (millisecondes). */
export interface Interval {
  start: number;
  end: number;
}

const MIN = 60_000;

/** Début de la fenêtre où l'on cherche la nuit dernière : la veille à 18 h. */
export function nightWindowStart(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 18, 0);
}

const minutesOfDay = (t: number) => {
  const d = new Date(t);
  // Arrondi aux 5 minutes : c'est la précision utile, et le journal se règle par quarts d'heure.
  return (Math.round((d.getHours() * 60 + d.getMinutes()) / 5) * 5) % 1440;
};

/**
 * La nuit principale : on regroupe les morceaux séparés de moins de 90 minutes
 * (réveils nocturnes) et on garde le bloc le plus long. Moins d'une heure : ce n'est pas une nuit.
 */
export function mainSleep(intervals: Interval[], now: Date): SleepEntry | null {
  const from = nightWindowStart(now).getTime();
  const parts = intervals
    .filter((i) => i.end > i.start && i.end > from && i.start < now.getTime())
    .map((i) => ({ start: Math.max(i.start, from - 6 * 60 * MIN), end: Math.min(i.end, now.getTime()) }))
    .sort((a, b) => a.start - b.start);
  if (!parts.length) return null;

  const blocks: Interval[] = [];
  for (const p of parts) {
    const last = blocks[blocks.length - 1];
    if (last && p.start - last.end <= 90 * MIN) last.end = Math.max(last.end, p.end);
    else blocks.push({ ...p });
  }
  const best = blocks.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a));
  if (best.end - best.start < 60 * MIN) return null;
  return { coucher: minutesOfDay(best.start), lever: minutesOfDay(best.end) };
}
