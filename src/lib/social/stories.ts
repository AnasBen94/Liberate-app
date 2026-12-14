import type { Friend, Story } from './types';

/** Les stories d'une personne, dans l'ordre où elles ont été publiées. */
export interface StoryGroup {
  userId: string;
  friend: Friend | null;
  stories: Story[];
  /** Au moins une story pas encore vue. */
  unseen: boolean;
  /** Au moins une story de quête (mise en avant). */
  hasQuest: boolean;
  last: number;
}

export const STORY_TTL_MS = 24 * 3600 * 1000;

/**
 * Range les stories par personne : celles pas encore vues d'abord, puis celles qui contiennent une quête
 * validée (la vraie vie passe avant la photo libre), puis les plus récentes. Les miennes sont à part.
 */
export function groupStories(all: Story[], me: string, friends: Friend[], seen: readonly string[], now = Date.now()) {
  const live = all.filter((s) => now - s.createdAt < STORY_TTL_MS);
  const byId = new Map(friends.map((f) => [f.id, f]));
  const groups = new Map<string, StoryGroup>();
  for (const s of [...live].sort((a, b) => a.createdAt - b.createdAt)) {
    if (s.userId !== me && !byId.has(s.userId)) continue;
    const g = groups.get(s.userId) ?? { userId: s.userId, friend: byId.get(s.userId) ?? null, stories: [], unseen: false, hasQuest: false, last: 0 };
    g.stories.push(s);
    g.unseen ||= !seen.includes(s.id);
    g.hasQuest ||= s.kind === 'quest';
    g.last = Math.max(g.last, s.createdAt);
    groups.set(s.userId, g);
  }
  const mine = groups.get(me) ?? null;
  const friendsGroups = [...groups.values()]
    .filter((g) => g.userId !== me)
    .sort((a, b) => Number(b.unseen) - Number(a.unseen) || Number(b.hasQuest) - Number(a.hasQuest) || b.last - a.last);
  return { mine, friends: friendsGroups };
}

/** Première story à montrer dans un groupe : la première pas encore vue, sinon la première. */
export function firstUnseen(g: StoryGroup, seen: readonly string[]) {
  const i = g.stories.findIndex((s) => !seen.includes(s.id));
  return i < 0 ? 0 : i;
}
