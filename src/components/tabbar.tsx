import type { BottomTabBarProps } from 'expo-router/tabs';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tap } from '@/lib/device';
import { socialEnabled } from '@/lib/social';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

import { NativeTabBar } from '../../modules/liberate-tabbar';

import { Glyph, type GlyphName } from './brand';
import { GlassBg, glassHost, glassShadow } from './glass';

/**
 * Cinq onglets au plus, avec leur nom sous l'icône (guide iOS) : Aujourd'hui, Amis, Explorer (carte, et les
 * sorties depuis la carte), Journal, Progrès. Le profil s'ouvre depuis la photo de profil, en haut des écrans.
 */
const ORDER = ['index', 'amis', 'carte', 'journal', 'progres'].filter((n) => n !== 'amis' || socialEnabled);
const ICONS: Record<string, GlyphName> = { index: 'today', carte: 'map', amis: 'users', journal: 'journal', progres: 'progress' };
/** Les mêmes icônes en SF Symbols, pour la barre native d'iOS. */
const SYMBOLS: Record<string, string> = { index: 'sun.max', carte: 'map', amis: 'person.2', journal: 'book.closed', progres: 'chart.bar' };

/** Place à laisser en bas des écrans pour que rien ne passe sous la barre flottante. */
export const TAB_BAR_SPACE = 120;

const BAR_ENTER = FadeInDown.delay(450)
  .duration(450)
  .easing(Easing.bezier(0.16, 1, 0.3, 1))
  .reduceMotion(ReduceMotion.System);

/**
 * Barre d'onglets flottante en pilule.
 * - Sur iPhone : la barre native en SwiftUI (module liberate-tabbar), avec le Liquid Glass d'iOS 26, comme les grandes
 *   applis. Elle n'envoie que l'onglet touché : la navigation reste celle d'Expo Router.
 * - Ailleurs (Android, web, Expo Go) : la même barre en verre, dessinée ici, avec une pastille violette sur l'onglet actif.
 */
export function BottomTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  // Première arrivée sur l'accueil : la barre monte doucement après le contenu (une seule fois).
  const [firstArrival] = useState(() => !useApp.getState().firstRun.homeWelcomeSeen);
  const routes = ORDER.map((name) => state.routes.find((r) => r.name === name)).filter((r) => r !== undefined);

  if (NativeTabBar) {
    const selected = routes.findIndex((r) => r.key === state.routes[state.index]?.key);
    return (
      <View pointerEvents="box-none" style={[st.wrap, { bottom: Math.max(insets.bottom, 12) + 2 }]}>
        <Animated.View entering={firstArrival ? BAR_ENTER : undefined} style={st.native}>
          <NativeTabBar
            items={routes.map((r) => ({ key: r.key, label: descriptors[r.key].options.title ?? r.name, symbol: SYMBOLS[r.name] ?? 'circle' }))}
            selectedIndex={Math.max(0, selected)}
            tint={colors.accentInk}
            ink={colors.ink}
            onSelect={(e) => {
              const route = routes[e.nativeEvent.index];
              if (!route || route.key === state.routes[state.index]?.key) return;
              tap();
              navigateToTab(route.key);
            }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <View pointerEvents="box-none" style={[st.wrap, { bottom: Math.max(insets.bottom, 12) + 6 }]}>
      <Animated.View
        entering={firstArrival ? BAR_ENTER : undefined}
        style={[st.bar, glassHost, glassShadow, Platform.OS === 'android' && st.solid]}
        accessibilityRole="tablist"
      >
        <GlassBg />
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
              <View style={[st.pill, focused && st.pillOn]}>
                <Glyph name={ICONS[name] ?? 'today'} size={22} color={focused ? colors.onBrand : colors.ink} strokeWidth={focused ? 2.2 : 1.9} />
              </View>
              <Text style={[st.label, focused && st.labelOn]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  native: { alignSelf: 'stretch', height: 70 },
  bar: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', borderRadius: 999, padding: 6, maxWidth: 460, alignContent: 'center' },
  // Sur Android, le flou n'est pas garanti : un fond presque plein garde les noms lisibles.
  solid: { backgroundColor: `${colors.surface}F0` },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 58, gap: 3 },
  pill: { paddingHorizontal: 14, paddingVertical: 4, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.brand },
  label: { fontFamily: fonts.medium, fontSize: 10, color: colors.ink },
  labelOn: { fontFamily: fonts.semibold, color: colors.accent },
});
