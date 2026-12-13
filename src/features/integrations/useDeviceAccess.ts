import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { calendarAccess, type CalendarAccess } from '@/lib/integrations/calendar';
import { healthAccess, type HealthAccess } from '@/lib/integrations/health';
import { tr } from '@/i18n/tr';

/** État des accès Agenda et Santé, relu au retour dans l'appli (après un passage dans les réglages). */
export function useDeviceAccess() {
  const [cal, setCal] = useState<CalendarAccess | null>(null);
  const [health, setHealth] = useState<HealthAccess | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    void Promise.all([calendarAccess(), healthAccess()]).then(([c, h]) => {
      if (!alive) return;
      setCal(c);
      setHealth(h);
    });
    return () => {
      alive = false;
    };
  }, [tick]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setTick((t) => t + 1));
    return () => sub.remove();
  }, []);

  return { cal, health, refresh: () => setTick((t) => t + 1) };
}

/** Phrase courte quand un accès n'est pas possible ici. */
export function accessHint(a: CalendarAccess | HealthAccess | null): string | null {
  switch (a) {
    case 'unavailable':
      return tr('Disponible dans l’appli iPhone et Android.');
    case 'devbuild':
      return tr('Expo Go n’y a pas accès : installe l’appli Liberate (build de développement).');
    case 'denied':
      return tr('Accès refusé. Tu peux l’ouvrir dans les réglages du téléphone.');
    case 'needs-app':
      return tr('Installe ou mets à jour Health Connect depuis le Play Store.');
    default:
      return null;
  }
}
