import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { BottomTabBar } from '@/components/tabbar';
import { DuoSync } from '@/features/duo/sync';
import { RewardHost } from '@/features/today/RewardHost';
import { socialEnabled } from '@/lib/social';
import { colors } from '@/theme';
import { tr } from '@/i18n/tr';

/**
 * Onglets : les écrans défilent sous une barre noire flottante en forme de pilule.
 * Sorties et Profil n'ont pas d'icône : c'est la barre (`ORDER`) qui les laisse de côté. Ne pas leur mettre
 * `href: null` : depuis expo-router 58, un onglet masqué ainsi renvoie à l'accueil quand on l'ouvre.
 */
export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Tabs tabBar={(props) => <BottomTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
        <Tabs.Screen name="index" options={{ title: tr('Aujourd\'hui') }} />
        <Tabs.Screen name="sorties" options={{ title: tr('Sorties') }} />
        <Tabs.Screen name="carte" options={{ title: tr('Explorer') }} />
        <Tabs.Screen name="amis" options={{ title: tr('Amis'), href: socialEnabled ? undefined : null }} />
        <Tabs.Screen name="journal" options={{ title: tr('Journal') }} />
        <Tabs.Screen name="progres" options={{ title: tr('Progrès') }} />
        <Tabs.Screen name="profil" options={{ title: tr('Profil') }} />
      </Tabs>
      <DuoSync />
      <RewardHost />
    </View>
  );
}
