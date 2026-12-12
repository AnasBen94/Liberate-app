import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { track } from '@/lib/analytics';
import { useApp } from '@/store/app';

import { syncNotifications } from './scheduler';

// Appli ouverte : un rappel n'a plus de raison de s'afficher, la personne est déjà là.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/**
 * À monter une fois, à la racine : reprogramme les rappels à l'ouverture, au retour dans l'appli
 * et quand ce qui les change bouge (quête validée, réglages, langue, prénom), puis ouvre
 * le bon écran quand on touche un rappel.
 */
export function useNotifications() {
  const hydrated = useApp((s) => s.hydrated);
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated || Platform.OS === 'web') return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // Petit délai : regroupe les changements et laisse passer l'ouverture par un rappel.
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void syncNotifications(), 1200);
    };
    soon();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && soon());
    const unsub = useApp.subscribe((s, prev) => {
      if (
        s.settings !== prev.settings ||
        s.lang !== prev.lang ||
        s.lastQuestDay !== prev.lastQuestDay ||
        s.done.length !== prev.done.length ||
        s.profile.prenom !== prev.profile.prenom ||
        s.plan !== prev.plan ||
        s.onboarded !== prev.onboarded ||
        s.freezes !== prev.freezes ||
        s.friendCount !== prev.friendCount
      )
        soon();
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
      unsub();
    };
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || Platform.OS === 'web') return;
    const handle = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const data = response.notification.request.content.data as { id?: string; url?: string; type?: string; template?: string } | undefined;
      const id = data?.id ?? response.notification.request.identifier;
      if (!id || handled.current === id) return;
      handled.current = id;
      useApp.getState().markNotifOpened(id);
      track('notification_opened', { type: data?.type ?? 'unknown', template: data?.template ?? 'unknown' });
      const url = data?.url;
      if (url && url !== '/') router.push(url as never);
      void Notifications.clearLastNotificationResponseAsync().catch(() => {});
    };
    // Appli lancée en touchant un rappel, puis rappels touchés pendant qu'elle tourne.
    void Notifications.getLastNotificationResponseAsync().then(handle).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  }, [hydrated]);
}
