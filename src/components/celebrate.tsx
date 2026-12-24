import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { Txt } from '@/components/ui';
import { Glass } from '@/components/glass';
import { colors, fonts } from '@/theme';

const N = 26;

/**
 * Explosion de confettis. Change `burst` (un compteur) pour la relancer.
 * Une seule valeur animée pilote toutes les particules, sur le thread UI.
 */
export function Confetti({ burst, palette, originY = 0.6 }: { burst: number; palette: string[]; originY?: number }) {
  const t = useSharedValue(0);
  const parts = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const a = (Math.PI * 2 * i) / N + (i % 3) * 0.2;
        const speed = 120 + ((i * 37) % 90);
        return {
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 160,
          rot: ((i * 53) % 360) - 180,
          w: 6 + (i % 3) * 2,
          h: 10 + (i % 2) * 4,
          color: palette[i % palette.length],
          round: i % 4 === 0,
        };
      }),
    [palette],
  );

  useEffect(() => {
    if (!burst) return;
    t.value = 0;
    t.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System });
  }, [burst, t]);

  if (!burst) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'flex-start' }]}>
      <View style={{ position: 'absolute', top: `${originY * 100}%`, left: '50%' }}>
        {parts.map((p, i) => (
          <Particle key={i} t={t} {...p} />
        ))}
      </View>
    </View>
  );
}

function Particle({ t, vx, vy, rot, w, h, color, round }: { t: SharedValue<number>; vx: number; vy: number; rot: number; w: number; h: number; color: string; round: boolean }) {
  const st = useAnimatedStyle(() => {
    const p = t.value;
    return {
      opacity: p === 0 ? 0 : 1 - Math.max(0, (p - 0.65) / 0.35),
      transform: [{ translateX: vx * p }, { translateY: vy * p + 420 * p * p }, { rotate: `${rot * p * 3}deg` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: w, height: round ? w : h, borderRadius: round ? w / 2 : 2, backgroundColor: color }, st]} />;
}

/** « +40 XP » qui s'envole et disparaît. */
export function FloatingXp({ burst, xp }: { burst: number; xp: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!burst) return;
    t.value = 0;
    t.value = withTiming(1, { duration: 1000, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System });
  }, [burst, t]);
  const st = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : t.value < 0.7 ? 1 : 1 - (t.value - 0.7) / 0.3,
    transform: [{ translateY: -110 * t.value }, { scale: 0.8 + 0.4 * Math.min(1, t.value * 2) }],
  }));
  if (!burst) return null;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', alignSelf: 'center', top: '45%' }, st]}>
      <Glass tone="brand" style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <Txt v="h3" style={{ color: colors.onBrand, fontFamily: fonts.bold }}>+{xp} XP</Txt>
      </Glass>
    </Animated.View>
  );
}
