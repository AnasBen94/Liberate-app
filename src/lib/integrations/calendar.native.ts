/**
 * Agenda du téléphone (iPhone et Android), avec expo-calendar.
 * - Lecture : les rendez-vous servent à proposer des créneaux libres. Rien n'est envoyé au serveur.
 * - Écriture : séances et sorties vont dans un calendrier « Liberate » à part, facile à masquer ou supprimer.
 * Expo Go ne contient pas ce module : il faut l'appli installée (build de développement ou de production).
 */
import { isRunningInExpoGo } from 'expo';
import * as Cal from 'expo-calendar';
import { Platform } from 'react-native';

import type { Busy } from '@/lib/slots';

import type { CalendarAccess, NewEvent } from './calendar';
import { tr } from '@/i18n/tr';

export type { CalendarAccess, NewEvent } from './calendar';
export const CALENDAR_NAME = tr('Liberate');
const COLOR = '#7C5CFF';

const toAccess = (p: Cal.PermissionResponse): CalendarAccess =>
  p.granted ? 'granted' : p.status === 'undetermined' || p.canAskAgain ? 'undetermined' : 'denied';

export async function calendarAccess(): Promise<CalendarAccess> {
  if (isRunningInExpoGo()) return 'devbuild';
  try {
    return toAccess(await Cal.getCalendarPermissions());
  } catch {
    return 'unavailable';
  }
}

export async function requestCalendar(): Promise<CalendarAccess> {
  if (isRunningInExpoGo()) return 'devbuild';
  try {
    // Accès complet : il faut lire les rendez-vous pour trouver les créneaux libres.
    return toAccess(await Cal.requestCalendarPermissions());
  } catch {
    return 'unavailable';
  }
}

export async function busyBetween(from: Date, to: Date): Promise<Busy[]> {
  try {
    const cals = await Cal.getCalendars(Cal.EntityTypes.EVENT);
    const ids = cals.filter((c) => c.title !== CALENDAR_NAME).map((c) => c.id);
    if (!ids.length) return [];
    const events = await Cal.listEvents(ids, from, to);
    return events
      .filter((e) => !e.allDay && e.availability !== Cal.Availability.FREE)
      .map((e) => ({ start: new Date(e.startDate).getTime(), end: new Date(e.endDate).getTime() }))
      .filter((b) => Number.isFinite(b.start) && b.end > b.start);
  } catch {
    return [];
  }
}

/** Le calendrier « Liberate » : on le retrouve, sinon on le crée. */
async function liberateCalendar(): Promise<Cal.ExpoCalendar> {
  const cals = await Cal.getCalendars(Cal.EntityTypes.EVENT);
  const mine = cals.find((c) => c.title === CALENDAR_NAME && c.allowsModifications);
  if (mine) return mine;
  if (Platform.OS === 'ios') {
    // Même compte que le calendrier par défaut (iCloud le plus souvent) ; sinon, le calendrier par défaut lui-même.
    const def = Cal.getDefaultCalendarSync();
    try {
      return await Cal.createCalendar({ title: CALENDAR_NAME, color: COLOR, entityType: Cal.EntityTypes.EVENT, sourceId: def.source.id, source: def.source });
    } catch {
      return def;
    }
  }
  return Cal.createCalendar({
    title: CALENDAR_NAME,
    color: COLOR,
    entityType: Cal.EntityTypes.EVENT,
    name: 'liberate',
    ownerAccount: 'liberate',
    accessLevel: Cal.CalendarAccessLevel.OWNER,
    source: { isLocalAccount: true, name: CALENDAR_NAME, type: Cal.SourceType.LOCAL },
  });
}

const timeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

export async function addEvent(e: NewEvent): Promise<string | null> {
  try {
    const cal = await liberateCalendar();
    const ev = await cal.createEvent({
      title: e.title,
      startDate: e.start,
      endDate: e.end,
      notes: e.notes,
      location: e.location,
      timeZone: timeZone(),
      alarms: e.alarmMin ? [{ relativeOffset: -e.alarmMin }] : [],
    });
    return ev.id;
  } catch {
    return null;
  }
}

export async function removeEvent(id: string): Promise<boolean> {
  try {
    const ev = await Cal.ExpoCalendarEvent.get(id);
    await ev.delete();
    return true;
  } catch {
    // Déjà supprimé à la main dans l'agenda : rien à faire.
    return false;
  }
}
