/**
 * Agenda du téléphone : version web (et repli). Le vrai lien vit dans calendar.native.ts.
 * Les deux fichiers exposent exactement les mêmes fonctions.
 */
import type { Busy } from '@/lib/slots';
import { tr } from '@/i18n/tr';

/**
 * unavailable : pas d'agenda ici (web) · devbuild : il faut l'appli Liberate installée (pas Expo Go)
 * undetermined : on peut demander · denied : refusé, à rouvrir dans les réglages · granted : accès accordé
 */
export type CalendarAccess = 'unavailable' | 'devbuild' | 'undetermined' | 'denied' | 'granted';

export interface NewEvent {
  title: string;
  start: Date;
  end: Date;
  notes?: string;
  location?: string;
  /** Rappel, en minutes avant le début. */
  alarmMin?: number;
}

export const CALENDAR_NAME = tr('Liberate');

export async function calendarAccess(): Promise<CalendarAccess> {
  return 'unavailable';
}

export async function requestCalendar(): Promise<CalendarAccess> {
  return 'unavailable';
}

/** Rendez-vous de l'agenda entre deux dates (hors calendrier Liberate et journées entières). */
export async function busyBetween(_from: Date, _to: Date): Promise<Busy[]> {
  return [];
}

/** Ajoute un événement au calendrier « Liberate » et renvoie son identifiant. */
export async function addEvent(_e: NewEvent): Promise<string | null> {
  return null;
}

export async function removeEvent(_id: string): Promise<boolean> {
  return false;
}
