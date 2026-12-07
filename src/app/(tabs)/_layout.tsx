import { Tabs } from 'expo-router';

import { Glyph } from '@/components/brand';
import { colors, fonts } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Aujourd'hui", tabBarIcon: ({ color }) => <Glyph name="today" color={color} /> }} />
      <Tabs.Screen name="sorties" options={{ title: 'Sorties', tabBarIcon: ({ color }) => <Glyph name="pin" color={color} /> }} />
      <Tabs.Screen name="journal" options={{ title: 'Journal', tabBarIcon: ({ color }) => <Glyph name="journal" color={color} /> }} />
      <Tabs.Screen name="progres" options={{ title: 'Progrès', tabBarIcon: ({ color }) => <Glyph name="progress" color={color} /> }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: ({ color }) => <Glyph name="profile" color={color} /> }} />
    </Tabs>
  );
}
