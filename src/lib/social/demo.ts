import type { ChatMessage, Friend, Moment, SocialApi, TodayMoments } from './types';

/**
 * Aperçu sans serveur : trois amis fictifs, clairement marqués « démo », pour voir les écrans.
 * Rien ne quitte le téléphone et ces amis ne répondent pas. Jamais utilisé quand Supabase est branché.
 */

const ME = 'moi';
const IMG = {
  repas: require('../../../assets/illustrations/repas.png'),
  muscle: require('../../../assets/illustrations/muscle.png'),
  eau: require('../../../assets/illustrations/eau.png'),
  meditation: require('../../../assets/illustrations/meditation.png'),
  focus: require('../../../assets/illustrations/focus.png'),
  sommeil: require('../../../assets/illustrations/sommeil.png'),
};

const FRIENDS: Friend[] = [
  { id: 'demo-lea', prenom: 'Léa', demo: true },
  { id: 'demo-yanis', prenom: 'Yanis', demo: true },
  { id: 'demo-ines', prenom: 'Inès', demo: true },
];

const ago = (min: number) => Date.now() - min * 60000;

let messages: ChatMessage[] = [
  { id: 'd1', from: 'demo-lea', to: ME, kind: 'text', body: 'Tu viens au footing de samedi ?', media: null, durationMs: null, momentId: null, createdAt: ago(190), readAt: ago(180) },
  { id: 'd2', from: ME, to: 'demo-lea', kind: 'text', body: 'Carrément, 9 h au parc ?', media: null, durationMs: null, momentId: null, createdAt: ago(175), readAt: ago(170) },
  { id: 'd3', from: 'demo-lea', to: ME, kind: 'photo', body: null, media: IMG.repas, durationMs: null, momentId: null, createdAt: ago(60), readAt: null },
  { id: 'd4', from: 'demo-lea', to: ME, kind: 'text', body: 'Mon repas de la quête du jour 😄', media: null, durationMs: null, momentId: null, createdAt: ago(59), readAt: null },
  { id: 'd5', from: 'demo-yanis', to: ME, kind: 'text', body: 'Série de 12 jours, je lâche rien', media: null, durationMs: null, momentId: null, createdAt: ago(600), readAt: ago(590) },
];

let mine: Moment | null = null;
const friendMoments = (day: string): Moment[] => [
  { id: 'm-lea', userId: 'demo-lea', day, back: IMG.muscle, front: IMG.meditation, caption: 'Séance haut du corps ✅', createdAt: ago(35) },
  { id: 'm-yanis', userId: 'demo-yanis', day, back: IMG.focus, front: IMG.eau, caption: 'Révisions, 25 minutes chrono', createdAt: ago(80) },
];
const listeners = new Set<(m: ChatMessage) => void>();
let seq = 0;

export function demoSocial(): SocialApi {
  return {
    mode: 'demo',
    me: ME,
    friends: async () => FRIENDS,
    createInvite: async () => 'DEMO2026',
    acceptInvite: async (code) => {
      if (code.trim().toUpperCase() === 'DEMO2026') return { ok: false, error: 'self' };
      return { ok: false, error: 'invalid' };
    },
    conversation: async (friendId) => messages.filter((m) => m.from === friendId || m.to === friendId).sort((a, b) => a.createdAt - b.createdAt),
    inbox: async () => {
      const out: Record<string, ChatMessage> = {};
      for (const m of [...messages].sort((a, b) => b.createdAt - a.createdAt)) {
        const other = m.from === ME ? m.to : m.from;
        if (!out[other]) out[other] = m;
      }
      return out;
    },
    send: async (friendId, msg) => {
      const m: ChatMessage = {
        id: `local-${++seq}-${Date.now()}`,
        from: ME,
        to: friendId,
        kind: msg.kind,
        body: msg.body?.trim() || null,
        media: msg.fileUri ?? null,
        durationMs: msg.durationMs ?? null,
        momentId: msg.momentId ?? null,
        createdAt: Date.now(),
        readAt: null,
      };
      messages = [...messages, m];
      return m;
    },
    markRead: async (friendId) => {
      messages = messages.map((m) => (m.from === friendId && !m.readAt ? { ...m, readAt: Date.now() } : m));
    },
    subscribe: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    today: async (day): Promise<TodayMoments> => {
      const friends = friendMoments(day);
      const own = mine && mine.day === day ? mine : null;
      return { mine: own, friends: own ? friends : [], postedCount: friends.length };
    },
    postMoment: async (day, backUri, frontUri, caption) => {
      mine = { id: `mine-${day}`, userId: ME, day, back: backUri, front: frontUri, caption: caption.trim() || null, createdAt: Date.now() };
      return mine;
    },
    mediaUrl: async (_bucket, media) => media,
    block: async () => {},
    report: async () => {},
  };
}
