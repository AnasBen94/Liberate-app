import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tap } from '@/lib/device';
import { colors, fonts } from '@/theme';

import { Glyph, type GlyphName } from './brand';

/** Onglets affichés, dans l'ordre. Le profil s'ouvre depuis l'avatar, en haut des écrans. */
const ORDER = ['index', 'sorties', 'carte', 'journal', 'progres'];
const ICONS: Record<string, GlyphName> = { index: 'calendarOk', sorties: 'compass', carte: 'map', journal: 'journal', progres: 'progress' };

/** Hauteur de la barre hors zone de sécurité : les écrans s'arrêtent au-dessus, coins arrondis. */
export const TAB_BAR_HEIGHT = 72;

/**
 * Barre d'onglets noire, pleine largeur. L'écran au-dessus a ses coins du bas arrondis
 * (voir `sceneStyle` dans le layout des onglets), ce qui donne l'effet de feuille posée sur la barre.
 */
export function BottomTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[st.bar, { paddingBottom: Math.max(insets.bottom, 10) }]} accessibilityRole="tablist">
      {ORDER.map((name) => {
        const i = state.routes.findIndex((r) => r.name === name);
        if (i < 0) return null;
        const route = state.routes[i];
        const focused = state.index === i;
        const label = descriptors[route.key].options.title ?? route.name;
        const color = focused ? colors.white : colors.barMuted;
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
            <Glyph name={ICONS[name] ?? 'today'} size={25} color={color} strokeWidth={focused ? 2.2 : 1.8} />
            <Text style={[st.label, { color }]} numberOfLines={1}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.bar, paddingTop: 8, paddingHorizontal: 4, minHeight: TAB_BAR_HEIGHT },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 56 },
  label: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 16 },
});
