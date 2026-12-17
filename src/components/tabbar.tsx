import type { BottomTabBarProps } from 'expo-router/tabs';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tap } from '@/lib/device';
import { socialEnabled } from '@/lib/social';
import { useApp } from '@/store/app';
import { colors } from '@/theme';

import { Glyph, type GlyphName } from './brand';

/** Onglets affichés, dans l'ordre. Le profil s'ouvre depuis la photo de profil, en haut des écrans. */
const ORDER = ['index', 'sorties', 'carte', 'amis', 'journal', 'progres'].filter((n) => n !== 'amis' || socialEnabled);
const ICONS: Record<string, GlyphName> = { index: 'today', sorties: 'compass', carte: 'map', amis: 'users', journal: 'journal', progres: 'progress' };
/** Avec six onglets, les ronds rétrécissent pour tenir sur un petit écran. */
const DOT = ORDER.length > 5 ? 52 : 60;

/** Place à laisser en bas des écrans pour que rien ne passe sous la barre flottante. */
export const TAB_BAR_SPACE = 120;

const BAR_ENTER = FadeInDown.delay(450)
  .duration(450)
  .easing(Easing.bezier(0.16, 1, 0.3, 1))
  .reduceMotion(ReduceMotion.System);

/** Barre d'onglets noire en pilule, posée au-dessus du contenu. L'onglet actif est un rond blanc. */
export function BottomTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  // Première arrivée sur l'accueil : la barre monte doucement après le contenu (une seule fois).
  const [firstArrival] = useState(() => !useApp.getState().firstRun.homeWelcomeSeen);
  return (
    <View pointerEvents="box-none" style={[st.wrap, { bottom: Math.max(insets.bottom, 12) + 6 }]}>
      <Animated.View
        entering={firstArrival ? BAR_ENTER : undefined}
        style={st.bar}
        accessibilityRole="tablist"
      >
        {ORDER.map((name) => {
          const i = state.routes.findIndex((r) => r.name === name);
          if (i < 0) return null;
          const route = state.routes[i];
          const focused = state.index === i;
          const label = descriptors[route.key].options.title ?? route.name;
          return (
            <Pressable
              key={route.key}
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
              <View style={[st.dot, { width: DOT, height: DOT, borderRadius: DOT / 2 }, focused && st.dotOn]}>
                <Glyph name={ICONS[name] ?? 'today'} size={ORDER.length > 5 ? 22 : 24} color={focused ? colors.ink : colors.white} strokeWidth={focused ? 2.2 : 1.9} />
              </View>
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  bar: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bar, borderRadius: 999, padding: 6, maxWidth: 460, alignContent: 'center' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 60 },
  dot: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: colors.white },
});
