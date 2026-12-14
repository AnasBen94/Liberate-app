import { describe, expect, it } from 'vitest';

import { firstUnseen, groupStories } from '../social/stories';
import type { Friend, Story } from '../social/types';

const now = 1_800_000_000_000;
const min = 60_000;
const friends: Friend[] = [
  { id: 'a', prenom: 'A' },
  { id: 'b', prenom: 'B' },
  { id: 'c', prenom: 'C' },
];
const story = (id: string, userId: string, ago: number, kind: Story['kind'] = 'free'): Story => ({
  id,
  userId,
  kind,
  media: 'x',
  caption: null,
  questTitle: kind === 'quest' ? 'Salle' : null,
  xp: kind === 'quest' ? 15 : null,
  createdAt: now - ago * min,
});

describe('stories', () => {
  it('met les stories pas vues, puis les quêtes, puis les plus récentes en premier', () => {
    const all = [story('1', 'a', 10), story('2', 'b', 50, 'quest'), story('3', 'c', 5), story('4', 'me', 3)];
    const { mine, friends: g } = groupStories(all, 'me', friends, ['3'], now);
    expect(mine?.stories.map((s) => s.id)).toEqual(['4']);
    expect(g.map((x) => x.userId)).toEqual(['b', 'a', 'c']);
  });

  it('oublie les stories de plus de 24 h et celles de personnes qui ne sont pas amies', () => {
    const all = [story('1', 'a', 25 * 60), story('2', 'z', 5), story('3', 'b', 60)];
    const { friends: g } = groupStories(all, 'me', friends, [], now);
    expect(g.map((x) => x.userId)).toEqual(['b']);
  });

  it('reprend à la première story pas vue', () => {
    const { friends: g } = groupStories([story('1', 'a', 30), story('2', 'a', 20), story('3', 'a', 10)], 'me', friends, ['1'], now);
    expect(g[0].stories.map((s) => s.id)).toEqual(['1', '2', '3']);
    expect(firstUnseen(g[0], ['1'])).toBe(1);
    expect(firstUnseen(g[0], ['1', '2', '3'])).toBe(0);
  });
});
