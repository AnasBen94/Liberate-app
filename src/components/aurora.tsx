import { useEffect, useId } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Fond « aurore » : de grandes taches de couleur floues qui dérivent lentement.
 * C'est ce qui donne de la matière au verre posé dessus (il réfracte et teinte ces couleurs).
 */
export function Aurora({ intensity = 1 }: { intensity?: number }) {
  const { width: w, height: h } = useWindowDimensions();
  const blobs = [
    { color: '#A762F5', o: 0.5, size: w * 1.15, x: w * 0.35, y: -w * 0.45, dx: -w * 0.12, dy: w * 0.08, dur: 15000 },
    { color: '#FF7AB6', o: 0.32, size: w * 1.0, x: -w * 0.5, y: h * 0.18, dx: w * 0.15, dy: w * 0.1, dur: 18000 },
    { color: '#FFB36B', o: 0.3, size: w * 0.95, x: w * 0.4, y: h * 0.45, dx: -w * 0.1, dy: -w * 0.12, dur: 16000 },
    { color: '#6EA8FF', o: 0.28, size: w * 0.95, x: -w * 0.35, y: h * 0.72, dx: w * 0.12, dy: -w * 0.08, dur: 20000 },
  ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {blobs.map((b, i) => (
        <Blob key={i} {...b} o={b.o * intensity} />
      ))}
    </View>
  );
}

function Blob({ color, o, size, x, y, dx, dy, dur }: { color: string; o: number; size: number; x: number; y: number; dx: number; dy: number; dur: number }) {
  const id = 'b' + useId().replace(/:/g, '');
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: dur, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }), -1, true);
  }, [t, dur]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: dx * t.value }, { translateY: dy * t.value }, { scale: 1 + 0.08 * t.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size }, st]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={o} />
            <Stop offset="0.55" stopColor={color} stopOpacity={o * 0.45} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}
