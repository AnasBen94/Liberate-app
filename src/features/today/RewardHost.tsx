import { router } from 'expo-router';

import { useReward } from '@/store/reward';

import { RewardSheet } from './RewardSheet';

/**
 * Affiche la récompense où que la quête ait été validée (Aujourd'hui, Journal, détail, séance).
 * Après un passage de niveau, enchaîne sur l'écran de métamorphose.
 */
export function RewardHost() {
  const outcome = useReward((s) => s.outcome);
  const clear = useReward((s) => s.clear);
  const close = () => {
    const o = outcome;
    clear();
    if (o?.leveledUp) setTimeout(() => router.push({ pathname: '/level-up', params: { level: String(o.level) } }), 250);
  };
  return <RewardSheet outcome={outcome} onClose={close} />;
}
