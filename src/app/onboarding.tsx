import { useLocalSearchParams } from 'expo-router';

import Onboarding from '@/features/onboarding/Onboarding';

export default function OnboardingScreen() {
  // Depuis l'intro : on saute l'écran de bienvenue. « demo » remplit un profil d'exemple.
  const { start, demo } = useLocalSearchParams<{ start?: string; demo?: string }>();
  return <Onboarding intro={start === '1' || demo === '1'} demo={demo === '1'} />;
}
