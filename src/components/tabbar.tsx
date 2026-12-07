import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tap } from '@/lib/device';
import { colors } from '@/theme';
import { bouncy, spring } from '@/theme/motion';

import { Glyph, type GlyphName } from './brand';
import { Glass, GlassGroup } from './glass';

const ORDER = ['index', 'sorties', '__scan', 'journal', 'progres'];
const ICONS: Record<string, GlyphName> = { index: 'today', sorties: 'pin', journal: 'journal', progres: 'progress', profil: 'profile' };
const SIZE = 56;

/**
 * Barre d'onglets en verre liquide. La lentille de sélection glisse d'un onglet à l'autre
 * en s'étirant comme une goutte, puis reprend sa forme. Le bouton central (ajouter un repas)
 * est une goutte violette à part, qui fusionne visuellement avec la barre sur iOS 26.
 */
export function FloatingTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [xs, setXs] = useState<Record<string, number>>({});
  const x = useSharedValue(-1);
  const stretch = useSharedValue(1);
  const squash = useSharedValue(1);
  const rot = useSharedValue(0);
  const lift = useSharedValue(1);
  const start = useSharedValue(0);
  const minX = useSharedValue(0);
  const maxX = useSharedValue(0);
  const active = state.routes[state.index]?.name;

  useEffect(() => {
    const v = Object.values(xs);
    if (!v.length) return;
    minX.value = Math.min(...v);
    maxX.value = Math.max(...v);
  }, [xs, minX, maxX]);

  // Fin du glisser : la lentille se pose sur l'onglet le plus proche.
  // (Lu via une référence : le geste garde la même fonction d'un rendu à l'autre.)
  const latest = useRef({ xs, active, routes: state.routes, navigateToTab });
  latest.current = { xs, active, routes: state.routes, navigateToTab };
  const snap = useCallback(
    (pos: number) => {
      const { xs: pos0, active: cur, routes, navigateToTab: go } = latest.current;
      const entries = Object.entries(pos0);
      if (!entries.length) return;
      const [name] = entries.reduce((best, e) => (Math.abs(e[1] - pos) < Math.abs(best[1] - pos) ? e : best));
      const route = routes.find((r) => r.name === name);
      if (route && name !== cur) {
        tap();
        go(route.key);
      } else x.value = withSpring(pos0[cur] ?? pos, spring);
    },
    [x],
  );
  const dragging = useSharedValue(false);
  const draggedAt = useRef(0);
  const markDrag = useCallback(() => {
    draggedAt.current = Date.now();
  }, []);

  // On peut faire glisser la lentille d'un onglet à l'autre, comme sur iOS 26 : elle grossit et s'étire sous le doigt.
  const drag = usePanGesture({
    activeOffsetX: [-10, 10],
    onActivate: () => {
      'worklet';
      dragging.value = true;
      start.value = x.value;
      lift.value = withSpring(1.18, bouncy);
    },
    onUpdate: (e) => {
      'worklet';
      x.value = Math.min(maxX.value, Math.max(minX.value, start.value + e.translationX));
      stretch.value = 1 + Math.min(0.4, Math.abs(e.velocityX) / 2500);
    },
    onFinalize: () => {
      'worklet';
      if (!dragging.value) return;
      dragging.value = false;
      runOnJS(markDrag)();
      lift.value = withSpring(1, bouncy);
      stretch.value = withSpring(1, bouncy);
      runOnJS(snap)(x.value);
    },
  });

  useEffect(() => {
    const target = xs[active];
    if (target === undefined) return;
    if (x.value < 0) {
      x.value = target;
      return;
    }
    // Effet goutte : la lentille s'allonge pendant le trajet, s'aplatit un peu, puis rebondit.
    const dist = Math.min(1, Math.abs(target - x.value) / 160);
    stretch.value = withSequence(withTiming(1 + 0.45 * dist, { duration: 140 }), withSpring(1, bouncy));
    squash.value = withSequence(withTiming(1 - 0.12 * dist, { duration: 140 }), withSpring(1, bouncy));
    x.value = withSpring(target, spring);
  }, [active, xs, x, stretch, squash]);

  const lens = useAnimatedStyle(() => ({
    opacity: x.value < 0 ? 0 : 1,
    transform: [{ translateX: Math.max(0, x.value) }, { scale: lift.value }, { scaleX: stretch.value }, { scaleY: squash.value }],
  }));
  const rotStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  const onLayout = (name: string) => (e: LayoutChangeEvent) => {
    const lx = e.nativeEvent.layout.x;
    setXs((m) => (m[name] === lx ? m : { ...m, [name]: lx }));
  };

  const tabs = ORDER.filter((n) => n !== '__scan');
  const renderTab = (name: string) => {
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
        onPressIn={() => {
          // Appui : la lentille gonfle légèrement, comme du verre qu'on presse.
          if (focused) stretch.value = withSequence(withTiming(1.08, { duration: 90 }), withSpring(1, bouncy));
        }}
        onPress={() => {
          // Un glisser de la lentille ne doit pas se terminer en appui sur l'onglet de départ.
          if (focused || Date.now() - draggedAt.current < 400) return;
          tap();
          navigateToTab(route.key);
        }}
        style={st.item}
      >
        {/* Sous la lentille, l'icône est grossie, comme à travers une loupe. */}
        <Glyph name={ICONS[route.name] ?? 'today'} size={focused ? 25 : 22} color={focused ? colors.brand : colors.ink} strokeWidth={focused ? 2.4 : 2} />
      </Pressable>
    );
  };

  return (
    <View pointerEvents="box-none" style={[st.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <GlassGroup spacing={14} style={st.row}>
        <View style={[st.barShadow, { flex: 1 }]}>
          <GestureDetector gesture={drag}>
          <Glass radius={999} interactive style={st.bar}>
            <Animated.View pointerEvents="none" style={[st.lensWrap, lens]}>
              <Glass radius={SIZE / 2} style={st.lens} pointerEvents="none">
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(124,57,214,0.18)' }]} />
              </Glass>
            </Animated.View>
            {tabs.map(renderTab)}
          </Glass>
          </GestureDetector>
        </View>
        <View style={st.scanShadow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ajouter un repas"
            onPress={() => {
              tap();
              rot.value = withSequence(withTiming(90, { duration: 160 }), withSpring(0, spring));
              router.push('/add-meal');
            }}
          >
            <Glass radius={SIZE / 2 + 4} tone="brand" interactive style={st.scan}>
              <Animated.View style={rotStyle}>
                <Glyph name="plus" size={28} color={colors.white} strokeWidth={2.6} />
              </Animated.View>
            </Glass>
          </Pressable>
        </View>
      </GlassGroup>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barShadow: { borderRadius: 999, shadowColor: '#1E1F22', shadowOpacity: 0.16, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 6, minHeight: SIZE + 12 },
  lensWrap: { position: 'absolute', top: 6, left: 0, width: SIZE, height: SIZE, borderRadius: SIZE / 2, shadowColor: '#7C39D6', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  lens: { width: SIZE, height: SIZE },
  item: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  scanShadow: { borderRadius: 999, shadowColor: '#7C39D6', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
  scan: { width: SIZE + 12, height: SIZE + 12, alignItems: 'center', justifyContent: 'center' },
});

