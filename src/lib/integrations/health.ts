/**
 * Santé du téléphone : version web (et repli).
 * iPhone : health.ios.ts (Apple Santé et Forme) · Android : health.android.ts (Health Connect).
 * Les trois fichiers exposent les mêmes fonctions. Les données lues restent sur le téléphone.
 */
import type { SleepEntry } from '@/lib/trackers';
import { tr } from '@/i18n/tr';

/**
 * unavailable : pas de données santé ici · devbuild : il faut l'appli Liberate installée (pas Expo Go)
 * needs-app : Health Connect à installer ou mettre à jour · ready : on peut demander l'accès
 */
export type HealthAccess = 'unavailable' | 'devbuild' | 'needs-app' | 'ready';

export interface HealthScopes {
  sleep: boolean;
  steps: boolean;
  workouts: boolean;
}

/** Nom de l'appli santé du téléphone, tel que la personne le connaît. */
export const HEALTH_NAME = tr('Santé');

export async function healthAccess(): Promise<HealthAccess> {
  return 'unavailable';
}

/** Ouvre la demande d'accès du système. Renvoie false si la personne a tout refusé. */
export async function requestHealth(_s: HealthScopes): Promise<boolean> {
  return false;
}

/** Nuit dernière (coucher et lever), ou null si rien n'est enregistré. */
export async function readLastNight(_now = new Date()): Promise<SleepEntry | null> {
  return null;
}

/** Pas faits depuis minuit, ou null si illisible. */
export async function readStepsToday(_now = new Date()): Promise<number | null> {
  return null;
}

/** Enregistre une séance de renforcement. */
export async function saveWorkout(_start: Date, _end: Date, _title: string): Promise<boolean> {
  return false;
}

/** Ouvre l'appli santé du téléphone (pour gérer les accès). */
export function openHealthApp() {}
