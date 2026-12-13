/**
 * Health Connect (Android) avec react-native-health-connect.
 * Lecture : sommeil et pas. Écriture : séances guidées terminées.
 * Rien de ce qui est lu ici n'est envoyé au serveur.
 * Le module est chargé à la demande : l'appli démarre même là où il manque (Expo Go).
 */
import { isRunningInExpoGo } from 'expo';
import type * as HealthConnect from 'react-native-health-connect';

import type { SleepEntry } from '@/lib/trackers';

import type { HealthAccess, HealthScopes } from './health';
import { mainSleep, nightWindowStart } from './sleep';
import { tr } from '@/i18n/tr';

export type { HealthAccess, HealthScopes } from './health';
export const HEALTH_NAME = tr('Health Connect');

// Constantes Health Connect (voir SdkAvailabilityStatus et ExerciseType).
const SDK_AVAILABLE = 3;
const SDK_UPDATE_REQUIRED = 2;
const STRENGTH_TRAINING = 70;

let mod: typeof HealthConnect | null | undefined;
let ready = false;
async function hc() {
  if (mod === undefined) {
    if (isRunningInExpoGo()) mod = null;
    else {
      try {
        mod = await import('react-native-health-connect');
      } catch {
        mod = null;
      }
    }
  }
  if (mod && !ready) {
    try {
      ready = await mod.initialize();
    } catch {
      ready = false;
    }
  }
  return mod && ready ? mod : null;
}

export async function healthAccess(): Promise<HealthAccess> {
  if (isRunningInExpoGo()) return 'devbuild';
  try {
    const m = mod === undefined ? await import('react-native-health-connect') : mod;
    if (!m) return 'unavailable';
    const status = await m.getSdkStatus();
    if (status === SDK_AVAILABLE) return 'ready';
    return status === SDK_UPDATE_REQUIRED ? 'needs-app' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export async function requestHealth(s: HealthScopes): Promise<boolean> {
  const m = await hc();
  if (!m) return false;
  const perms: HealthConnect.Permission[] = [];
  if (s.sleep) perms.push({ accessType: 'read', recordType: 'SleepSession' });
  if (s.steps) perms.push({ accessType: 'read', recordType: 'Steps' });
  if (s.workouts) perms.push({ accessType: 'write', recordType: 'ExerciseSession' });
  if (!perms.length) return true;
  try {
    const granted = await m.requestPermission(perms);
    return granted.length > 0;
  } catch {
    return false;
  }
}

const range = (from: Date, to: Date) => ({ operator: 'between' as const, startTime: from.toISOString(), endTime: to.toISOString() });

export async function readLastNight(now = new Date()): Promise<SleepEntry | null> {
  const m = await hc();
  if (!m) return null;
  try {
    const { records } = await m.readRecords('SleepSession', { timeRangeFilter: range(nightWindowStart(now), now) });
    return mainSleep(records.map((r) => ({ start: Date.parse(r.startTime), end: Date.parse(r.endTime) })), now);
  } catch {
    return null;
  }
}

export async function readStepsToday(now = new Date()): Promise<number | null> {
  const m = await hc();
  if (!m) return null;
  try {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const r = await m.aggregateRecord({ recordType: 'Steps', timeRangeFilter: range(start, now) });
    return Math.round(r.COUNT_TOTAL ?? 0);
  } catch {
    return null;
  }
}

export async function saveWorkout(start: Date, end: Date, title: string): Promise<boolean> {
  const m = await hc();
  if (!m) return false;
  try {
    await m.insertRecords([{ recordType: 'ExerciseSession', exerciseType: STRENGTH_TRAINING, title, startTime: start.toISOString(), endTime: end.toISOString() }]);
    return true;
  } catch {
    return false;
  }
}

export function openHealthApp() {
  void hc().then((m) => m?.openHealthConnectSettings());
}
