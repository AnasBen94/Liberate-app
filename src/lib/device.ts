import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Réglé depuis l'écran Réglages (et au démarrage, depuis l'état sauvegardé).
let hapticsOn = true;
export function setHaptics(on: boolean) {
  hapticsOn = on;
}

export function tap() {
  if (hapticsOn && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

export function success() {
  if (hapticsOn && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Vibration d'avertissement : choix refusé (limite atteinte, champ invalide). */
export function warn() {
  if (hapticsOn && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
}


