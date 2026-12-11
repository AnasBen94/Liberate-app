import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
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

/** Demande système, affichée seulement après l'écran qui explique ce que les notifications apportent. */
export async function askNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const res = await Notifications.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

/** Un seul rappel par jour, à l'heure choisie. Remplace le précédent. */
export async function scheduleDailyReminder(hour: number, prenom: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Tes quêtes t\'attendent', body: `${prenom ? prenom + ', u' : 'U'}ne quête de plus et ta série continue.` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0 },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelReminders() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
