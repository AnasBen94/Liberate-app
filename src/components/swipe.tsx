import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Glyph } from '@/components/brand';
import { Glass } from '@/components/glass';
import { Txt } from '@/components/ui';
import { colors, fonts, isDark } from '@/theme';
import { spring } from '@/theme/motion';

const KNOB = 52;
const PAD = 6;

/**
 * « Glisser pour valider » : on fait glisser le rond jusqu'au bout pour confirmer.
 * Évite les validations par erreur et rend le geste satisfaisant.
 * Un simple appui sur le rond valide aussi, pour l'accessibilité.
 */
export function SwipeToConfirm({
  label,
  doneLabel,
  done,
  onConfirm,
  tint,
  onActiveChange,
}: {
  label: string;
  doneLabel: string;
  done: boolean;
  onConfirm: () => void;
  /** Fond plein (sur fond clair). Sans teinte, le rail est en verre sombre, pour les images. */
  tint?: string;
  /** Prévient le parent pendant le geste (ex. pour bloquer un défilement horizontal). */
  onActiveChange?: (active: boolean) => void;
}) {
  const notify = (a: boolean) => onActiveChange?.(a);
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  const max = Math.max(0, w - KNOB - PAD * 2);

  const pan = usePanGesture({
    enabled: !done && max > 0,
    activeOffsetX: [-6, 6],
    onBegin: () => {
      'worklet';
      runOnJS(notify)(true);
    },
    onFinalize: () => {
      'worklet';
      runOnJS(notify)(false);
    },
    onUpdate: (e) => {
      'worklet';
      x.value = Math.min(max, Math.max(0, e.translationX));
    },
    onDeactivate: () => {
      'worklet';
      if (x.value > max * 0.78) {
        x.value = withSpring(max, spring);
        runOnJS(onConfirm)();
      } else {
        x.value = withSpring(0, spring);
      }
    },
  });

  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: done ? max : x.value }] }));
  const fill = useAnimatedStyle(() => ({ width: (done ? max : x.value) + KNOB + PAD }));
  const text = useAnimatedStyle(() => ({ opacity: done ? 1 : interpolate(x.value, [0, Math.max(1, max * 0.6)], [1, 0]) }));

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={[st.track, tint ? { backgroundColor: tint } : null]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={done ? doneLabel : label}
      accessibilityState={{ disabled: done }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => !done && onConfirm()}
    >
      {tint ? null : <Glass tone="dark" style={StyleSheet.absoluteFill} pointerEvents="none" />}
      <Animated.View style={[st.fill, fill, done && { backgroundColor: 'rgba(31,157,87,0.9)' }]} />
      <Animated.View style={[StyleSheet.absoluteFill, st.center, text]} pointerEvents="none">
        <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{done ? doneLabel : `${label}  ›››`}</Txt>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[st.knob, knob]}>
          <Glyph name={done ? 'check' : 'arrow'} size={22} color={done ? colors.successFill : colors.onPastel} strokeWidth={2.5} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const st = StyleSheet.create({
  track: { height: KNOB + PAD * 2, borderRadius: 999, padding: PAD, justifyContent: 'center', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 999, backgroundColor: isDark ? 'rgba(195,155,255,0.45)' : 'rgba(124,57,214,0.85)' },
  center: { alignItems: 'center', justifyContent: 'center' },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
});
