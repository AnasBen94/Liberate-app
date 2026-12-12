import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { BottomTabBar } from '@/components/tabbar';
import { RewardHost } from '@/features/today/RewardHost';
import { socialEnabled } from '@/lib/social';
import { colors } from '@/theme';

/** Onglets : les écrans défilent sous une barre noire flottante en forme de pilule. */
export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Tabs tabBar={(props) => <BottomTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
        <Tabs.Screen name="index" options={{ title: "Aujourd'hui" }} />
        <Tabs.Screen name="sorties" options={{ title: 'Sorties' }} />
        <Tabs.Screen name="carte" options={{ title: 'Carte' }} />
        <Tabs.Screen name="amis" options={{ title: 'Amis', href: socialEnabled ? undefined : null }} />
        <Tabs.Screen name="journal" options={{ title: 'Journal' }} />
        <Tabs.Screen name="progres" options={{ title: 'Progrès' }} />
        <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
      </Tabs>
      <RewardHost />
    </View>
  );
}
