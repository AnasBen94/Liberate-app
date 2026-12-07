import type { SceneKind } from '@/components/scene';
import type { EventCategory } from '@/lib/irl';
import type { Quest } from '@/lib/types';

const BY_QUEST: Record<string, SceneKind> = {
  gym: 'corps',
  meal: 'food',
  sleep: 'soiree',
  learn: 'esprit',
  mood: 'esprit',
  family: 'liens',
  friend: 'liens',
  couple: 'liens',
  outing: 'nature',
  screen: 'fun',
};

export const sceneForQuest = (q: Quest): SceneKind => (q.id.startsWith('irl-') ? 'fun' : BY_QUEST[q.id] ?? 'nature');
export const sceneForCategory = (c: EventCategory): SceneKind => c;
