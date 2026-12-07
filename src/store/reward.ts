import { create } from 'zustand';

import type { QuestOutcome } from './app';

/**
 * Récompense en attente d'affichage. N'importe quel écran (détail d'une quête, séance guidée)
 * peut valider une quête ; l'écran Aujourd'hui affiche ensuite la récompense.
 */
export const useReward = create<{ outcome: QuestOutcome | null; show: (o: QuestOutcome) => void; clear: () => void }>()((set) => ({
  outcome: null,
  show: (outcome) => set({ outcome }),
  clear: () => set({ outcome: null }),
}));
