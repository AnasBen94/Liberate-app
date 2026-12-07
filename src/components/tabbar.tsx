import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tap } from '@/lib/device';
import { colors } from '@/theme';
import { spring } from '@/theme/motion';

import { Glyph, type GlyphName } from './brand';

const ORDER = ['index', 'sorties', '__scan', 'journal', 'progres'];
const ICONS: Record<string, GlyphName> = { index: 'today', sorties: 'pin', journal: 'journal', progres: 'progress', profil: 'profile' };
const SIZE = 56;

/**
 * Barre d'onglets flottante en verre sombre. Le rond blanc glisse en ressort vers l'onglet actif ;
 * le bouton central violet (ajouter un repas) pivote à l'appui. Profil s'ouvre depuis l'avatar.
 */
export function FloatingTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [xs, setXs] = useState<Record<string, number>>({});
  const pill = useSharedValue(-1);
  const rot = useSharedValue(0);
  const active = state.routes[state.index]?.name;

  useEffect(() => {
    const x = xs[active];
    if (x === undefined) return;
    pill.value = pill.value < 0 ? x : withSpring(x, spring);
  }, [active, xs, pill]);

  const pillStyle = useAnimatedStyle(() => ({ opacity: pill.value < 0 ? 0 : 1, transform: [{ translateX: Math.max(0, pill.value) }] }));
  const rotStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  const onLayout = (name: string) => (e: LayoutChangeEvent) => {
    const x = e.nativeEvent.layout.x;
    setXs((m) => (m[name] === x ? m : { ...m, [name]: x }));
  };

  return (
    <View pointerEvents="box-none" style={[st.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={st.shadow}>
        <View style={st.bar}>
          {/* Verre sombre : flou de ce qui passe dessous, puis un voile pour garder le contraste. */}
          <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(30,31,34,0.82)' }]} />
          <Animated.View pointerEvents="none" style={[st.pill, pillStyle]} />
          {ORDER.map((name) => {
            if (name === '__scan') {
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel="Ajouter un repas"
                  onPress={() => {
                    tap();
                    rot.value = withSequence(withTiming(90, { duration: 160 }), withSpring(0, spring));
                    router.push('/add-meal');
                  }}
                  style={st.scan}
                >
                  <Animated.View style={rotStyle}>
                    <Glyph name="scan" size={26} color={colors.white} />
                  </Animated.View>
                </Pressable>
              );
            }
            const i = state.routes.findIndex((r) => r.name === name);
            if (i < 0) return null;
            const route = state.routes[i];
            const focused = state.index === i;
            const label = descriptors[route.key].options.title ?? route.name;
            return (
              <Pressable
                key={route.key}
                onLayout={onLayout(name)}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
                onPress={() => {
                  if (focused) return;
                  tap();
                  navigateToTab(route.key);
                }}
                style={st.item}
              >
                <Glyph name={ICONS[route.name] ?? 'today'} size={22} color={focused ? colors.dark : 'rgba(255,255,255,0.85)'} strokeWidth={focused ? 2.4 : 2} />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 20 },
  shadow: { alignSelf: 'stretch', borderRadius: 999, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 999, padding: 8, overflow: 'hidden' },
  pill: { position: 'absolute', top: 8, left: 0, width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.white },
  item: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  scan: { width: 64, height: 64, borderRadius: 22, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginVertical: -4 },
});
