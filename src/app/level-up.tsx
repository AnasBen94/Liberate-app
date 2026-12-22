import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Confetti } from '@/components/celebrate';
import { PressableScale } from '@/components/motion';
import { StageArt, stageKind } from '@/components/stage';
import { Txt } from '@/components/ui';
import { success } from '@/lib/device';
import { unlocksAt } from '@/lib/identity';
import { MAX_LEVEL, STAGES, stageName } from '@/lib/progression';
import { colors, fonts } from '@/theme';
import { bouncy } from '@/theme/motion';
import { tr } from '@/i18n/tr';

const RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI * 2) / 12;
  const b = a + Math.PI / 24;
  const R = 260;
  return `M0 0 L ${Math.cos(a - Math.PI / 24) * R} ${Math.sin(a - Math.PI / 24) * R} L ${Math.cos(b) * R} ${Math.sin(b) * R} Z`;
}).join(' ');

/**
 * Passage de niveau : l'ancienne forme se replie, la nouvelle éclot au milieu des rayons.
 * Si l'apparence ne change pas (ex. chenille 2 → 3), on garde la même forme et on la fait grandir.
 */
export default function LevelUp() {
  const { level: raw } = useLocalSearchParams<{ level?: string }>();
  const level = Math.min(MAX_LEVEL, Math.max(2, Number(raw) || 2));
  const prev = level - 1;
  const morph = stageKind(prev) !== stageKind(level);
  const [phase, setPhase] = useState<'avant' | 'apres'>(morph ? 'avant' : 'apres');
  const [burst, setBurst] = useState(0);

  const spin = useSharedValue(0);
  const scale = useSharedValue(morph ? 1 : 0.4);
  const rays = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const art = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1);
    const t1 = setTimeout(
      () => {
        if (morph) {
          // L'ancienne forme se recroqueville puis la nouvelle éclot.
          scale.value = withTiming(0.1, { duration: 280 });
        }
      },
      morph ? 700 : 0,
    );
    const t2 = setTimeout(
      () => {
        setPhase('apres');
        scale.value = withSequence(withTiming(0.4, { duration: 1 }), withSpring(1, bouncy));
        setBurst(1);
        success();
      },
      morph ? 1000 : 250,
    );
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [morph, scale, spin]);

  const next = level < MAX_LEVEL ? STAGES[level] : null;
  const unlocked = unlocksAt(level);

  return (
    <LinearGradient colors={['#2A0F52', '#4B1D8F', colors.brand]} style={{ flex: 1 }}>
      <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
        <Animated.View entering={FadeIn.duration(400)} style={st.center}>
          <Animated.View style={[st.rays, rays]} pointerEvents="none">
            <Svg width={520} height={520} viewBox="-260 -260 520 520">
              <Path d={RAYS} fill="#fff" opacity={0.07} />
            </Svg>
          </Animated.View>
          <Animated.View style={art}>
            <StageArt level={phase === 'avant' ? prev : level} size={220} />
          </Animated.View>
        </Animated.View>

        <View style={st.text}>
          <Animated.View entering={FadeInDown.delay(900).duration(500).reduceMotion(ReduceMotion.System)}>
            <Txt v="label" style={st.kicker}>{tr('NIVEAU SUPÉRIEUR')}</Txt>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(1050).duration(500).reduceMotion(ReduceMotion.System)}>
            <Txt v="display" style={st.level}>{tr('Niveau {0}', level)}</Txt>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(1200).duration(500).reduceMotion(ReduceMotion.System)}>
            <Txt v="h2" style={{ color: colors.white, textAlign: 'center' }}>{stageName(level)}</Txt>
            <Txt v="body" style={st.sub}>
              {next ? tr('Continue tes quêtes : prochaine étape, {0} au niveau {1}.', next.toLowerCase(), level + 1) : tr('Tu as atteint la dernière forme. Chapeau.')}
            </Txt>
          </Animated.View>
        </View>

        {unlocked.length ? (
          <Animated.View entering={FadeInDown.delay(1300).duration(500).reduceMotion(ReduceMotion.System)} style={st.unlocks}>
            <Txt v="label" style={st.unlockTitle}>{tr('Débloqué pour ton profil')}</Txt>
            <View style={st.unlockRow}>
              {unlocked.map((u) => (
                <View key={u.kind + u.label + (u.color ?? '')} style={[st.unlockChip, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                  {u.color ? <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: u.color, borderWidth: 1, borderColor: colors.white }} /> : null}
                  <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold }}>{u.label}</Txt>
                </View>
              ))}
            </View>
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.delay(1400).duration(500).reduceMotion(ReduceMotion.System)} style={{ paddingHorizontal: 24, gap: 6 }}>
          <PressableScale accessibilityRole="button" onPress={() => router.back()} style={st.cta}>
            <Txt v="label" style={{ color: colors.onPastel, fontFamily: fonts.semibold, fontSize: 16 }}>{tr('Continuer')}</Txt>
          </PressableScale>
          {unlocked.length ? (
            <PressableScale accessibilityRole="button" onPress={() => router.replace('/photo')} style={st.secondary}>
              <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{tr('Choisir mon style')}</Txt>
            </PressableScale>
          ) : null}
        </Animated.View>
        <Confetti burst={burst} palette={['#FFFFFF', '#F2B544', colors.brandLight, '#FF8FB1', '#7FD1FF']} originY={0.32} />
      </SafeAreaView>
    </LinearGradient>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, paddingBottom: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute' },
  text: { paddingHorizontal: 28, paddingBottom: 28, alignItems: 'center' },
  kicker: { color: 'rgba(255,255,255,0.7)', letterSpacing: 2, fontFamily: fonts.semibold, textAlign: 'center' },
  level: { color: colors.white, textAlign: 'center', fontSize: 44, lineHeight: 52, marginTop: 4 },
  sub: { color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 8 },
  unlocks: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 18 },
  unlockTitle: { color: 'rgba(255,255,255,0.75)', fontFamily: fonts.semibold, marginBottom: 8 },
  unlockRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  unlockChip: { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  secondary: { borderRadius: 999, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  cta: { backgroundColor: colors.white, borderRadius: 999, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
});
