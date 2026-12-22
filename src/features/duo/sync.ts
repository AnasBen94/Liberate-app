import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

import { track } from '@/lib/analytics';
import { DUO_QUESTS, type Duo } from '@/lib/duo';
import { localDay } from '@/lib/progression';
import { socialEnabled, useSocial, type SocialApi } from '@/lib/social';
import { useApp } from '@/store/app';
import { tr } from '@/i18n/tr';

let running: Promise<boolean> | null = null;
let again = false;

/**
 * Envoie ce qui attend (validations et mots faits hors connexion), puis relit les duos et les amis.
 * Sans réseau, rien n'est perdu : la file reste sur le téléphone. Renvoie false si ça n'a pas marché.
 */
export function syncDuos(api: SocialApi): Promise<boolean> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    let ok = true;
    do {
      again = false;
      try {
        for (const q of useApp.getState().duoQueue) {
          await api.checkDuo(q.duoId, q.day, q.word);
          useApp.getState().dropDuoQueue(q);
        }
        const day = localDay();
        const [friends, duos] = await Promise.all([api.friends(), api.duos(day)]);
        useApp.getState().rollDay();
        useApp.getState().setFriends(friends);
        useApp.getState().setDuos(duos.filter((d) => friends.some((f) => f.id === d.friendId)), day);
        ok = true;
      } catch {
        ok = false;
      }
    } while (again && ok);
    running = null;
    return ok;
  })();
  return running;
}

/** Tient les duos à jour : à l'ouverture, au retour dans l'appli et après chaque validation. À monter une seule fois. */
export function DuoSync() {
  const api = useSocial();
  const waiting = useApp((s) => s.duoQueue.length);
  useEffect(() => {
    if (api && socialEnabled) void syncDuos(api);
  }, [api, waiting]);
  useEffect(() => {
    if (!api || !socialEnabled) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void syncDuos(api);
    });
    return () => sub.remove();
  }, [api]);
  return null;
}

/** Les actions sur un duo, partagées entre l'accueil, Amis et l'écran « À deux ». */
export function useDuoActions() {
  const api = useSocial();
  const refresh = useCallback(async () => (api ? syncDuos(api) : false), [api]);
  const answer = useCallback(
    async (d: Duo, accept: boolean) => {
      if (!api) return false;
      const ok = await api.answerDuo(d.id, accept).catch(() => false);
      if (ok) track('duo_answered', { accept });
      await syncDuos(api);
      return ok;
    },
    [api],
  );
  const leave = useCallback(
    async (d: Duo) => {
      if (!api) return false;
      const ok = await api.leaveDuo(d.id).then(() => true, () => false);
      await syncDuos(api);
      return ok;
    },
    [api],
  );
  /** Un petit message dans la discussion, une fois par jour. */
  const nudge = useCallback(
    async (d: Duo) => {
      if (!api) return false;
      const ok = await api.send(d.friendId, { kind: 'text', body: tr('On fait notre quête aujourd’hui ? « {0} »', DUO_QUESTS[d.quest].title) }).then(() => true, () => false);
      if (ok) useApp.getState().markDuoNudged(d.id);
      return ok;
    },
    [api],
  );
  return { api, refresh, answer, leave, nudge };
}
