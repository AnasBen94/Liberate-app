import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';

import { Button, Txt } from '@/components/ui';
import { BADGES, stageName } from '@/lib/progression';
import type { QuestOutcome } from '@/store/app';
import { colors, radius, space } from '@/theme';

const tierColor = { Commun: '#B98A5A', Rare: colors.brand, Légendaire: '#D99A00' } as const;

export function RewardSheet({ outcome, onClose }: { outcome: QuestOutcome | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  if (!outcome) return null;
  const { chest, gained, leveledUp, level, quest } = outcome;
  const c = tierColor[chest.tier];
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={[st.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <Svg width={130} height={104} viewBox="0 0 120 96">
          <G stroke={c} strokeWidth={4} strokeLinecap="round" opacity={0.55}>
            <Line x1="60" y1="26" x2="60" y2="6" />
            <Line x1="38" y1="30" x2="26" y2="14" />
            <Line x1="82" y1="30" x2="94" y2="14" />
          </G>
          <Path d="M16 44 L28 24 L106 32 L104 44Z" fill={c} />
          <Path d="M16 44 L28 24 L34 25 L24 44Z" fill="#000" opacity={0.15} />
          <Rect x="16" y="44" width="88" height="46" rx="8" fill={c} />
          <Rect x="16" y="44" width="88" height="10" fill="#000" opacity={0.15} />
          <Rect x="52" y="52" width="16" height="18" rx="3" fill="#fff" opacity={0.92} />
        </Svg>
        <Txt v="caption" style={{ marginTop: 6 }}>{chest.tier} · {quest.title}</Txt>
        <Txt v="title" style={{ marginTop: 2, textAlign: 'center' }}>
          {chest.tier === 'Commun' ? 'Coffre ouvert' : chest.tier === 'Rare' ? 'Objet rare !' : 'Légendaire !'}
        </Txt>
        <Txt v="body" style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>
          {chest.badge ? `${BADGES[chest.badge].label} rejoint ta collection.` : `Bonus de ${chest.bonusXp} XP.`}
        </Txt>
        <Txt v="h2" style={{ color: colors.brand, marginTop: 8 }}>+{gained} XP</Txt>
        {leveledUp ? <Txt v="label" style={{ color: colors.brand, marginTop: 6 }}>Niveau {level} : {stageName(level)}</Txt> : null}
        <Button label="Continuer" onPress={onClose} style={{ alignSelf: 'stretch', marginTop: space.xl }} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,14,22,0.45)' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
    alignItems: 'center',
  },
});
