import { tr } from '@/i18n/tr';
import { DUO_MAX, type Duo } from '@/lib/duo';
import type { PortraitId } from '@/lib/portraits';
import { localDay } from '@/lib/progression';

import type { ChatMessage, Friend, FriendRequest, FriendState, Moment, SocialApi, SocialProfile, Story, TodayMoments } from './types';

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

let friends: Friend[] = [
  { id: 'demo-lea', prenom: tr('Léa'), pseudo: 'lea_run', color: 4, level: 7, picMode: 'avatar', portrait: 'p06', demo: true },
  { id: 'demo-yanis', prenom: tr('Yanis'), pseudo: 'yanis.b', color: 3, level: 4, picMode: 'avatar', portrait: 'p07', demo: true },
  { id: 'demo-ines', prenom: tr('Inès'), pseudo: 'ines_k', color: 1, level: 5, picMode: 'avatar', portrait: 'p08', demo: true },
];

/** Annuaire fictif pour essayer la recherche. Certains acceptent tout seuls après quelques secondes. */
const DIRECTORY: { id: string; pseudo: string; prenom: string; accepts?: boolean }[] = [
  { id: 'demo-sami', pseudo: 'sami.runs', prenom: tr('Sami'), accepts: true },
  { id: 'demo-sara', pseudo: 'sara_yoga', prenom: tr('Sara'), accepts: true },
  { id: 'demo-max', pseudo: 'max.fit', prenom: tr('Max') },
  { id: 'demo-nora', pseudo: 'nora_lit', prenom: tr('Nora'), accepts: true },
  { id: 'demo-samy', pseudo: 'samy_92', prenom: tr('Samy') },
  { id: 'demo-jules', pseudo: 'jules.velo', prenom: tr('Jules') },
];
const DIRECTORY_FACE: Record<string, PortraitId> = { 'demo-sami': 'p15', 'demo-sara': 'p04', 'demo-max': 'p13', 'demo-nora': 'p12', 'demo-samy': 'p09', 'demo-jules': 'p11' };
const sent = new Set<string>();
let incoming: FriendRequest[] = [{ id: 'demo-jules', pseudo: 'jules.velo', prenom: tr('Jules'), createdAt: Date.now() - 3 * 3600000 }];
const profile: SocialProfile = { pseudo: null, discoverable: null, minor: false };
const makeFriend = (id: string) => {
  const d = DIRECTORY.find((x) => x.id === id);
  if (d && !friends.some((f) => f.id === id)) friends = [...friends, { id, prenom: d.prenom, pseudo: d.pseudo, picMode: 'avatar', portrait: DIRECTORY_FACE[id] ?? null, demo: true }];
  sent.delete(id);
  incoming = incoming.filter((r) => r.id !== id);
};

const ago = (min: number) => Date.now() - min * 60000;

let messages: ChatMessage[] = [
  { id: 'd1', from: 'demo-lea', to: ME, kind: 'text', body: tr('Tu viens au footing de samedi ?'), media: null, durationMs: null, momentId: null, createdAt: ago(190), readAt: ago(180) },
  { id: 'd2', from: ME, to: 'demo-lea', kind: 'text', body: tr('Carrément, 9 h au parc ?'), media: null, durationMs: null, momentId: null, createdAt: ago(175), readAt: ago(170) },
  { id: 'd3', from: 'demo-lea', to: ME, kind: 'photo', body: null, media: IMG.repas, durationMs: null, momentId: null, createdAt: ago(60), readAt: null },
  { id: 'd4', from: 'demo-lea', to: ME, kind: 'text', body: tr('Mon repas de la quête du jour 😄'), media: null, durationMs: null, momentId: null, createdAt: ago(59), readAt: null },
  { id: 'd5', from: 'demo-yanis', to: ME, kind: 'text', body: tr('Série de 12 jours, je lâche rien'), media: null, durationMs: null, momentId: null, createdAt: ago(600), readAt: ago(590) },
];

let mine: Moment | null = null;
const friendMoments = (day: string): Moment[] => [
  { id: 'm-lea', userId: 'demo-lea', day, back: IMG.muscle, front: IMG.meditation, caption: tr('Séance haut du corps ✅'), createdAt: ago(35) },
  { id: 'm-yanis', userId: 'demo-yanis', day, back: IMG.focus, front: IMG.eau, caption: tr('Révisions, 25 minutes chrono'), createdAt: ago(80) },
];
// Stories fictives : deux stories de quête mises en avant, une libre.
let stories: Story[] = [
  { id: 's-lea-1', userId: 'demo-lea', kind: 'quest', media: IMG.muscle, caption: tr('Dos et biceps, nouveau record 💪'), questTitle: tr('Séance haut du corps'), xp: 15, createdAt: ago(40) },
  { id: 's-lea-2', userId: 'demo-lea', kind: 'free', media: IMG.repas, caption: tr('Bowl maison après la salle'), questTitle: null, xp: null, createdAt: ago(25) },
  { id: 's-ines-1', userId: 'demo-ines', kind: 'quest', media: IMG.meditation, caption: null, questTitle: tr('10 minutes de méditation'), xp: 15, createdAt: ago(95) },
  { id: 's-yanis-1', userId: 'demo-yanis', kind: 'free', media: IMG.focus, caption: tr('Révisions avant le partiel'), questTitle: null, xp: null, createdAt: ago(150) },
];

const back = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDay(d);
};
// Une quête à deux déjà lancée avec Léa (fictive) : elle a fait la sienne aujourd'hui.
let duos: Duo[] = [
  { id: 'demo-duo-lea', friendId: 'demo-lea', quest: 'marche', status: 'active', mine: true, days: [back(4), back(3), back(2), back(1)], meToday: false, friendToday: true, word: null },
];

const listeners = new Set<(m: ChatMessage) => void>();
let seq = 0;

/** L'aperçu suit l'âge saisi au premier lancement. */
export function setDemoMinor(minor: boolean) {
  profile.minor = minor;
}

export function demoSocial(): SocialApi {
  return {
    mode: 'demo',
    me: ME,
    friends: async () => friends,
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
        storyId: msg.storyId ?? null,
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
    stories: async () => stories.filter((x) => x.userId === ME || friends.some((f) => f.id === x.userId)),
    postStory: async (n) => {
      const story: Story = {
        id: `mine-story-${++seq}`,
        userId: ME,
        kind: n.kind,
        media: n.fileUri,
        caption: n.caption?.trim() || null,
        questTitle: n.kind === 'quest' ? (n.questTitle ?? null) : null,
        xp: n.kind === 'quest' ? (n.xp ?? null) : null,
        createdAt: Date.now(),
      };
      stories = [...stories, story];
      return story;
    },
    deleteStory: async (id) => {
      stories = stories.filter((x) => !(x.id === id && x.userId === ME));
    },
    duos: async (day) =>
      duos.map((d) => ({ ...d, days: d.meToday && d.friendToday ? [...new Set([...d.days, day])] : d.days, word: d.meToday && d.friendId === 'demo-lea' ? 'force' : null })),
    proposeDuo: async (friendId, quest) => {
      if (duos.some((d) => d.friendId === friendId)) return { ok: false, error: 'exists' };
      if (duos.length >= DUO_MAX) return { ok: false, error: 'limit' };
      const id = `demo-duo-${++seq}`;
      duos = [...duos, { id, friendId, quest, status: 'pending', mine: true, days: [], meToday: false, friendToday: false, word: null }];
      // Les amis fictifs acceptent tout seuls après quelques secondes.
      setTimeout(() => (duos = duos.map((d) => (d.id === id ? { ...d, status: 'active' } : d))), 4000);
      return { ok: true };
    },
    answerDuo: async (id, accept) => {
      duos = accept ? duos.map((d) => (d.id === id ? { ...d, status: 'active' } : d)) : duos.filter((d) => d.id !== id);
      return true;
    },
    checkDuo: async (id) => {
      duos = duos.map((d) => (d.id === id ? { ...d, meToday: true } : d));
      return true;
    },
    leaveDuo: async (id) => {
      duos = duos.filter((d) => d.id !== id);
    },
    block: async (id) => {
      duos = duos.filter((d) => d.friendId !== id);
      friends = friends.filter((f) => f.id !== id);
      incoming = incoming.filter((r) => r.id !== id);
    },
    profile: async () => ({ ...profile }),
    setPseudo: async (p) => {
      const v = p.trim().replace(/^@/, '').toLowerCase();
      if (!/^[a-z0-9._]{3,20}$/.test(v) || /^[._]|[._]$/.test(v)) return { ok: false, error: 'invalid' };
      if (DIRECTORY.some((d) => d.pseudo === v) || friends.some((f) => f.pseudo === v)) return { ok: false, error: 'taken' };
      profile.pseudo = v;
      return { ok: true, pseudo: v };
    },
    setDiscoverable: async (v) => {
      profile.discoverable = v;
    },
    search: async (q) => {
      const t = q.trim().replace(/^@/, '').toLowerCase();
      // Les fictifs sont tous adultes : un 15-17 ans ne les voit pas, comme sur le serveur.
      if (t.length < 3 || profile.minor !== false) return [];
      const state = (id: string): FriendState =>
        friends.some((f) => f.id === id) ? 'friend' : sent.has(id) ? 'sent' : incoming.some((r) => r.id === id) ? 'received' : 'none';
      const all = [...friends.map((f) => ({ id: f.id, pseudo: f.pseudo ?? '' })), ...DIRECTORY.filter((d) => !friends.some((f) => f.id === d.id))];
      return all
        .filter((u) => u.pseudo.startsWith(t))
        .sort((a, b) => Number(b.pseudo === t) - Number(a.pseudo === t) || a.pseudo.length - b.pseudo.length)
        .map((u) => ({ id: u.id, pseudo: u.pseudo, state: state(u.id) }));
    },
    request: async (id) => {
      if (!profile.pseudo) return { ok: false, error: 'pseudo_required' };
      if (incoming.some((r) => r.id === id)) {
        makeFriend(id);
        return { ok: true, state: 'friend' };
      }
      sent.add(id);
      if (DIRECTORY.find((d) => d.id === id)?.accepts) setTimeout(() => sent.has(id) && makeFriend(id), 4000);
      return { ok: true, state: 'sent' };
    },
    cancelRequest: async (id) => {
      sent.delete(id);
    },
    // Les fictifs sont adultes : un 15-17 ans ne reçoit pas leurs demandes, comme sur le serveur.
    requests: async () => (profile.minor === false ? incoming : []),
    respond: async (id, accept) => {
      if (accept) makeFriend(id);
      else incoming = incoming.filter((r) => r.id !== id);
      return true;
    },
    report: async () => {},
  };
}
