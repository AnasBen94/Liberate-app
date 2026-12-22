import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useNotifications } from '@/features/notifications/useNotifications';
import { applyLang, currentLang } from '@/i18n/tr';
import { useApp } from '@/store/app';
import { colors, isDark } from '@/theme';
import { followDevice } from '@/theme/mode';

/** Écrans où l'on ne perd rien si l'appli change de couleurs toute seule. */
const CALM_PATHS = new Set(['/', '/carte', '/sorties', '/journal', '/progres', '/profil', '/amis', '/reglages', '/bilan', '/programme', '/exercices']);

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  const hydrated = useApp((s) => s.hydrated);
  const ready = fontsLoaded && hydrated;
  useNotifications();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Langue choisie avant cette version (gardée seulement dans le profil) : on la reporte une fois.
  useEffect(() => {
    if (!hydrated) return;
    const lang = useApp.getState().lang;
    if (lang && lang !== currentLang()) void applyLang(lang);
  }, [hydrated]);

  // En « Auto », l'appli suit le téléphone quand on y revient, jamais au milieu d'une saisie ou d'une séance.
  const path = usePathname();
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && CALM_PATHS.has(path)) setTimeout(() => void followDevice(), 400);
    });
    return () => sub.remove();
  }, [path]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="intro" options={{ animation: 'fade' }} />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
          <Stack.Screen name="edit-profile" options={{ presentation: 'modal' }} />
          <Stack.Screen name="add-meal" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.75, 1] }} />
          <Stack.Screen name="new-plan" options={{ presentation: 'modal' }} />
          <Stack.Screen name="coach" options={{ presentation: 'modal' }} />
          <Stack.Screen name="event/[id]" />
          <Stack.Screen name="lieu/[id]" />
          <Stack.Screen name="quest/[id]" />
          <Stack.Screen name="seance" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
          <Stack.Screen name="level-up" options={{ presentation: 'transparentModal', animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="reglages" />
          <Stack.Screen name="rappels" />
          <Stack.Screen name="bilan" />
          <Stack.Screen name="duo" />
          <Stack.Screen name="defi" />
          <Stack.Screen name="moment" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="story/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="story-new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="objectif" options={{ presentation: 'modal' }} />
          <Stack.Screen name="programme" />
          <Stack.Screen name="exercices" />
          <Stack.Screen name="photo" options={{ presentation: 'modal' }} />
          <Stack.Screen name="avatar" options={{ presentation: 'modal' }} />
          <Stack.Screen name="guide" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
