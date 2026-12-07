import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { tap } from '@/lib/device';
import { colors } from '@/theme';

import { Glyph } from './brand';

const ORDER = ['index', 'sorties', '__scan', 'journal', 'progres'];
const ICONS: Record<string, 'today' | 'pin' | 'journal' | 'progress' | 'profile'> = {
  index: 'today',
  sorties: 'pin',
  journal: 'journal',
  progres: 'progress',
  profil: 'profile',
};

/** Barre d'onglets flottante : pilule sombre, onglet actif dans un rond blanc, bouton central violet pour ajouter un repas. Profil s'ouvre depuis l'avatar. */
export function FloatingTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[st.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={st.bar}>
        {ORDER.map((name) => {
          if (name === '__scan') {
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel="Ajouter un repas"
                onPress={() => {
                  tap();
                  router.push('/add-meal');
                }}
                style={st.scan}
              >
                <Glyph name="scan" size={26} color={colors.white} />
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
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                if (focused) return;
                tap();
                navigateToTab(route.key);
              }}
              style={[st.item, focused && st.itemOn]}
            >
              <Glyph name={ICONS[route.name] ?? 'today'} size={22} color={focused ? colors.dark : 'rgba(255,255,255,0.85)'} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 20 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    backgroundColor: colors.dark,
    borderRadius: 999,
    padding: 8,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  item: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  itemOn: { backgroundColor: colors.white },
  scan: { width: 64, height: 64, borderRadius: 22, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginVertical: -4 },
});
