/**
 * Apple Santé (et l'appli Forme) avec @kingstinct/react-native-healthkit.
 * Lecture : sommeil et pas. Écriture : séances guidées terminées.
 * Rien de ce qui est lu ici n'est envoyé au serveur.
 * Le module est chargé à la demande : l'appli démarre même là où il manque (Expo Go).
 */
import type * as HealthKit from '@kingstinct/react-native-healthkit';
import { isRunningInExpoGo } from 'expo';
import { Linking } from 'react-native';

import type { SleepEntry } from '@/lib/trackers';

import type { HealthAccess, HealthScopes } from './health';
import { mainSleep, nightWindowStart } from './sleep';
import { tr } from '@/i18n/tr';

export type { HealthAccess, HealthScopes } from './health';
export const HEALTH_NAME = tr('Santé');

// Valeurs Apple pour le sommeil : 0 = au lit, 2 = éveillé ; le reste = endormi (cœur, profond, paradoxal).
const IN_BED = 0;
const AWAKE = 2;
const SLEEP = 'HKCategoryTypeIdentifierSleepAnalysis';
const STEPS = 'HKQuantityTypeIdentifierStepCount';

let mod: typeof HealthKit | null | undefined;
async function hk() {
  if (mod !== undefined) return mod;
  if (isRunningInExpoGo()) return (mod = null);
  try {
    mod = await import('@kingstinct/react-native-healthkit');
  } catch {
    mod = null;
  }
  return mod;
}

export async function healthAccess(): Promise<HealthAccess> {
  if (isRunningInExpoGo()) return 'devbuild';
  const h = await hk();
  try {
    return h?.isHealthDataAvailable() ? 'ready' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export async function requestHealth(s: HealthScopes): Promise<boolean> {
  const h = await hk();
  if (!h) return false;
  const toRead: HealthKit.ObjectTypeIdentifier[] = [];
  const toShare: HealthKit.SampleTypeIdentifierWriteable[] = [];
  if (s.sleep) toRead.push(SLEEP);
  if (s.steps) toRead.push(STEPS);
  if (s.workouts) toShare.push('HKWorkoutTypeIdentifier');
  if (!toRead.length && !toShare.length) return true;
  try {
    // Apple ne dit jamais si la lecture a été refusée : on le voit seulement à des données vides.
    return await h.requestAuthorization({ toRead, toShare });
  } catch {
    return false;
  }
}

export async function readLastNight(now = new Date()): Promise<SleepEntry | null> {
  const h = await hk();
  if (!h) return null;
  try {
    const samples = await h.queryCategorySamples(SLEEP, { limit: 0, filter: { date: { startDate: nightWindowStart(now), endDate: now } } });
    const asleep = samples.filter((x) => Number(x.value) !== IN_BED && Number(x.value) !== AWAKE);
    // Certaines montres et applis ne notent que « au lit » : on s'en sert à défaut.
    const use = asleep.length ? asleep : samples.filter((x) => Number(x.value) === IN_BED);
    return mainSleep(use.map((x) => ({ start: x.startDate.getTime(), end: x.endDate.getTime() })), now);
  } catch {
    return null;
  }
}

export async function readStepsToday(now = new Date()): Promise<number | null> {
  const h = await hk();
  if (!h) return null;
  try {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const r = await h.queryStatisticsForQuantity(STEPS, ['cumulativeSum'], { filter: { date: { startDate: start, endDate: now } }, unit: 'count' });
    return Math.round(r.sumQuantity?.quantity ?? 0);
  } catch {
    return null;
  }
}

export async function saveWorkout(start: Date, end: Date, title: string): Promise<boolean> {
  const h = await hk();
  if (!h) return false;
  try {
    await h.saveWorkoutSample(h.WorkoutActivityType.traditionalStrengthTraining, [], start, end, undefined, { HKWorkoutBrandName: tr('Liberate'), Titre: title });
    return true;
  } catch {
    return false;
  }
}

export function openHealthApp() {
  void Linking.openURL('x-apple-health://').catch(() => Linking.openSettings());
}
