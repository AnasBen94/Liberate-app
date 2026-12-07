import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/tabbar';
import { RewardHost } from '@/features/today/RewardHost';
import { colors } from '@/theme';

/** Onglets avec la barre flottante sombre. Chaque écran garde ~120 px de marge en bas pour elle. */
export default function TabsLayout() {
  return (
    <>
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="index" options={{ title: "Aujourd'hui" }} />
      <Tabs.Screen name="sorties" options={{ title: 'Sorties' }} />
      <Tabs.Screen name="journal" options={{ title: 'Journal' }} />
      <Tabs.Screen name="progres" options={{ title: 'Progrès' }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
    </Tabs>
    <RewardHost />
    </>
  );
}
