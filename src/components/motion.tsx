import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { tap } from '@/lib/device';
import { appear, spring } from '@/theme/motion';

const APressable = Animated.createAnimatedComponent(Pressable);

/** Bouton qui se rétrécit légèrement à l'appui puis revient en ressort, avec retour haptique. */
export function PressableScale({
  children,
  style,
  scaleTo = 0.96,
  haptic = true,
  onPress,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number; haptic?: boolean }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      {...rest}
      onPressIn={(e) => {
        s.value = withSpring(scaleTo, spring);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.value = withSpring(1, spring);
        rest.onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) tap();
        onPress?.(e);
      }}
      style={[style, a]}
    >
      {children}
    </APressable>
  );
}

/** Fait apparaître un bloc en cascade (glisse vers le haut + fondu). */
export function Appear({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={appear(index)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Valeur qui glisse vers sa cible (compteurs, anneaux, jauges). Instantanée si le mouvement est réduit. */
export function useTween(target: number, ms = 700) {
  const [v, setV] = useState(target);
  // On repart toujours de la valeur affichée, pour qu'un changement en cours d'animation reste fluide.
  const shown = useRef(target);
  const reduce = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then((r) => (reduce.current = r)).catch(() => {});
  }, []);
  useEffect(() => {
    const start = shown.current;
    if (reduce.current || start === target) {
      shown.current = target;
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = Date.now();
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      shown.current = start + (target - start) * e;
      setV(shown.current);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/** Démarre à 0 au premier affichage pour que les chiffres « comptent ». */
export function useCountUp(target: number, ms = 800) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setT(target), 60);
    return () => clearTimeout(id);
  }, [target]);
  return useTween(t, ms);
}
