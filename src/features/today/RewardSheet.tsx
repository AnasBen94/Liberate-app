import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';

import { BadgeGlyph, Glyph } from '@/components/brand';
import { WeekFlames } from '@/components/streak';
import { Button, Txt } from '@/components/ui';
import { BADGES, stageName } from '@/lib/progression';
import { socialEnabled } from '@/lib/social';
import { nextMilestone } from '@/lib/streaks';
import type { QuestOutcome } from '@/store/app';
import { STORY_XP, isMinorProfile, socialPrefs, useApp } from '@/store/app';
import { colors, fonts, radius, space } from '@/theme';
import { tr } from '@/i18n/tr';

const tierColor = { Commun: '#B07AE0', Rare: colors.accent, Légendaire: '#E0559F' } as const;

/**
 * Récompense après une quête. La première quête du jour célèbre la série (flamme, semaine) ;
 * les suivantes montrent le coffre.
 */
export function RewardSheet({ outcome, onClose }: { outcome: QuestOutcome | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const history = useApp((s) => s.history);
  const showStreaks = useApp((s) => s.settings.showStreaks);
  // Partager la quête en story : seulement si les stories sont activées et qu'on a des amis.
  const canShare = useApp((s) => socialEnabled && socialPrefs(s.settings, isMinorProfile(s.profile)).stories && s.friendCount > 0);
  if (!outcome) return null;
  const { chest, gained, leveledUp, level, quest, streak, streakUp } = outcome;
  const c = tierColor[chest.tier];
  const goal = nextMilestone(streak);
  const reward = chest.badge ? tr('{0} rejoint ta collection', BADGES[chest.badge].label) : tr('Bonus de {0} XP', chest.bonusXp);

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr('Fermer')}>
        <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
      </Pressable>
      <View style={[st.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={st.handle} />
        <View style={st.titleRow}>
          <Txt v="label" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={1}>{quest.title}</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={onClose} style={st.close}>
            <Txt v="label">✕</Txt>
          </Pressable>
        </View>

        {streakUp && showStreaks ? (
          <>
            <View style={st.flame}>
              <Glyph name="flame" size={56} color={colors.accent} />
            </View>
            <Txt v="title" style={{ textAlign: 'center', marginTop: space.md }}>{tr('{0} jour{1} de série', streak, streak > 1 ? 's' : '')}</Txt>
            <Txt v="body" style={{ textAlign: 'center', color: colors.muted, marginTop: 4 }}>{tr('Bravo ! Plus que  {0} jour{1} pour atteindre {2}  jours.', goal - streak, goal - streak > 1 ? 's' : '', goal)}</Txt>
            <View style={st.weekBox}>
              <WeekFlames active={(d) => (history[d] ?? 0) > 0} />
            </View>
            <View style={st.chestLine}>
              {chest.badge ? (
                <View style={[st.badge, { backgroundColor: BADGES[chest.badge].color }]}><BadgeGlyph id={chest.badge} size={14} /></View>
              ) : null}
              <Txt v="small" style={{ flex: 1, color: colors.ink }}>{chest.tier} · {reward}</Txt>
              <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold }}>+{gained} XP</Txt>
            </View>
          </>
        ) : (
          <View style={{ alignItems: 'center' }}>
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
            <Txt v="title" style={{ marginTop: 2, textAlign: 'center' }}>
              {chest.tier === 'Commun' ? tr('Coffre ouvert') : chest.tier === 'Rare' ? tr('Objet rare !') : tr('Légendaire !')}
            </Txt>
            <Txt v="body" style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>{reward}.</Txt>
            <Txt v="h2" style={{ color: colors.accent, marginTop: 8 }}>+{gained} XP</Txt>
          </View>
        )}
        {leveledUp ? <Txt v="label" style={{ color: colors.accent, marginTop: 8, textAlign: 'center' }}>{tr('Niveau {0} : {1}', level, stageName(level))}</Txt> : null}
        {canShare ? (
          <Button
            label={tr('Partager en story · +{0} XP', STORY_XP.quest)}
            kind="secondary"
            onPress={() => {
              onClose();
              router.push({ pathname: '/story-new', params: { quest: quest.id } });
            }}
            style={{ marginTop: space.xl }}
          />
        ) : null}
        <Button label={tr('Continuer')} onPress={onClose} style={{ marginTop: canShare ? space.sm : space.xl }} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,14,22,0.3)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: space.xl, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.handle, marginBottom: space.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: space.md },
  close: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  flame: { alignSelf: 'center', width: 112, height: 112, borderRadius: 56, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  weekBox: { marginTop: space.lg, backgroundColor: colors.bg, borderRadius: radius.lg, padding: space.lg },
  chestLine: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: space.md, paddingHorizontal: 4 },
  badge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
