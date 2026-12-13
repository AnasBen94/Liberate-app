import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { BottomTabBar } from '@/components/tabbar';
import { RewardHost } from '@/features/today/RewardHost';
import { socialEnabled } from '@/lib/social';
import { colors } from '@/theme';
import { tr } from '@/i18n/tr';

/** Onglets : les écrans défilent sous une barre noire flottante en forme de pilule. */
export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Tabs tabBar={(props) => <BottomTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
        <Tabs.Screen name="index" options={{ title: tr('Aujourd\'hui') }} />
        <Tabs.Screen name="sorties" options={{ title: tr('Sorties') }} />
        <Tabs.Screen name="carte" options={{ title: tr('Carte') }} />
        <Tabs.Screen name="amis" options={{ title: tr('Amis'), href: socialEnabled ? undefined : null }} />
        <Tabs.Screen name="journal" options={{ title: tr('Journal') }} />
        <Tabs.Screen name="progres" options={{ title: tr('Progrès') }} />
        <Tabs.Screen name="profil" options={{ title: tr('Profil') }} />
      </Tabs>
      <RewardHost />
    </View>
  );
}
