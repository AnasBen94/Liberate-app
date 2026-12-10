import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { BottomTabBar } from '@/components/tabbar';
import { RewardHost } from '@/features/today/RewardHost';
import { colors } from '@/theme';

/** Onglets : chaque écran est une feuille sable aux coins du bas arrondis, posée sur la barre noire. */
export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bar }}>
      <Tabs
        tabBar={(props) => <BottomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.bg, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden' },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Aujourd'hui" }} />
        <Tabs.Screen name="sorties" options={{ title: 'Sorties' }} />
        <Tabs.Screen name="carte" options={{ title: 'Carte' }} />
        <Tabs.Screen name="journal" options={{ title: 'Journal' }} />
        <Tabs.Screen name="progres" options={{ title: 'Progrès' }} />
        <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
      </Tabs>
      <RewardHost />
    </View>
  );
}
