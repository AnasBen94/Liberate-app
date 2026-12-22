import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { DUO_QUESTS, isDuoWord, type Duo } from '@/lib/duo';
import { lookOf } from '@/lib/memoji';
import { supabase } from '@/lib/supabase';

import type {
  ChatMessage,
  DuoError,
  Friend,
  FriendRequest,
  FriendState,
  InviteError,
  Media,
  MediaBucket,
  Moment,
  OutgoingMessage,
  PseudoError,
  RequestError,
  SocialApi,
  SocialProfile,
  Story,
  UserResult,
} from './types';

/** Discussions et moments sur Supabase : tables protégées par RLS, fichiers privés, liens signés. */

type Row = Record<string, unknown>;

const toMessage = (r: Row): ChatMessage => ({
  id: String(r.id),
  from: String(r.sender_id),
  to: String(r.recipient_id),
  kind: r.kind as ChatMessage['kind'],
  body: (r.body as string | null) ?? null,
  media: (r.media_path as string | null) ?? null,
  durationMs: (r.duration_ms as number | null) ?? null,
  momentId: (r.moment_id as string | null) ?? null,
  storyId: (r.story_id as string | null) ?? null,
  createdAt: Date.parse(String(r.created_at)),
  readAt: r.read_at ? Date.parse(String(r.read_at)) : null,
});

const toMoment = (r: Row): Moment => ({
  id: String(r.id),
  userId: String(r.user_id),
  day: String(r.day),
  back: String(r.back_path),
  front: String(r.front_path),
  caption: (r.caption as string | null) ?? null,
  createdAt: Date.parse(String(r.created_at)),
});

const toStory = (r: Row): Story => ({
  id: String(r.id),
  userId: String(r.user_id),
  kind: r.kind === 'quest' ? 'quest' : 'free',
  media: String(r.media_path),
  caption: (r.caption as string | null) ?? null,
  questTitle: (r.quest_title as string | null) ?? null,
  xp: (r.xp as number | null) ?? null,
  createdAt: Date.parse(String(r.created_at)),
});

const ext = (mime: string) => (mime.includes('png') ? 'png' : mime.startsWith('audio/') ? (mime.includes('webm') ? 'webm' : 'm4a') : 'jpg');

async function readBytes(uri: string): Promise<ArrayBuffer> {
  if (Platform.OS === 'web') return (await fetch(uri)).arrayBuffer();
  return new File(uri).arrayBuffer();
}

function db() {
  if (!supabase) throw new Error('supabase_off');
  return supabase;
}

export function liveSocial(me: string): SocialApi {
  const upload = async (bucket: MediaBucket, uri: string, mime: string) => {
    const path = `${me}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext(mime)}`;
    const { error } = await db().storage.from(bucket).upload(path, await readBytes(uri), { contentType: mime, upsert: false });
    if (error) throw error;
    return path;
  };

  return {
    mode: 'live',
    me,

    async friends() {
      const { data, error } = await db().rpc('my_friends');
      if (error) throw error;
      return ((data ?? []) as Row[]).map(
        (r): Friend => ({
          id: String(r.id),
          prenom: String(r.prenom ?? ''),
          pseudo: (r.pseudo as string | null) ?? null,
          photo: (r.photo_path as string | null) ?? null,
          color: typeof r.color === 'number' ? r.color : null,
          level: typeof r.level === 'number' ? r.level : null,
          ...lookOf(r.avatar),
          avatarPath: (r.avatar_path as string | null) ?? null,
        }),
      );
    },

    async createInvite() {
      const { data, error } = await db().rpc('create_invite');
      if (error) throw error;
      return String(data);
    },

    async acceptInvite(code) {
      const { data, error } = await db().rpc('accept_invite', { invite_code: code });
      if (error) return { ok: false, error: 'network' as InviteError };
      const r = data as { ok: boolean; error?: InviteError; friend_id?: string; prenom?: string };
      return r.ok ? { ok: true, friend: { id: String(r.friend_id), prenom: r.prenom ?? '' } } : { ok: false, error: r.error ?? 'invalid' };
    },

    async conversation(friendId) {
      const { data, error } = await db()
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${me},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${me})`)
        .order('created_at', { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data as Row[]).map(toMessage);
    },

    async inbox() {
      const { data, error } = await db()
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) throw error;
      const out: Record<string, ChatMessage> = {};
      for (const m of (data as Row[]).map(toMessage)) {
        const other = m.from === me ? m.to : m.from;
        if (!out[other]) out[other] = m;
      }
      return out;
    },

    async send(friendId, msg: OutgoingMessage) {
      const media = msg.fileUri ? await upload('chat', msg.fileUri, msg.mime ?? 'image/jpeg') : null;
      const { data, error } = await db()
        .from('messages')
        .insert({
          sender_id: me,
          recipient_id: friendId,
          kind: msg.kind,
          body: msg.body?.trim() || null,
          media_path: media,
          duration_ms: msg.durationMs ?? null,
          moment_id: msg.momentId ?? null,
          story_id: msg.storyId ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return toMessage(data as Row);
    },

    async markRead(friendId) {
      await db().from('messages').update({ read_at: new Date().toISOString() }).eq('sender_id', friendId).eq('recipient_id', me).is('read_at', null);
    },

    subscribe(onMessage) {
      const channel = db()
        .channel(`inbox-${me}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` }, (p) => onMessage(toMessage(p.new as Row)))
        .subscribe();
      return () => {
        void db().removeChannel(channel);
      };
    },

    async today(day) {
      // La règle « voir après avoir posté » est appliquée par la base : sans moment, on ne reçoit que le sien.
      const { data, error } = await db().from('moments').select('*').eq('day', day);
      if (error) throw error;
      const all = (data as Row[]).map(toMoment);
      const mine = all.find((m) => m.userId === me) ?? null;
      const friends = all.filter((m) => m.userId !== me).sort((a, b) => b.createdAt - a.createdAt);
      return { mine, friends, postedCount: friends.length };
    },

    async postMoment(day, backUri, frontUri, caption) {
      const [back, front] = await Promise.all([upload('moments', backUri, 'image/jpeg'), upload('moments', frontUri, 'image/jpeg')]);
      const { data, error } = await db()
        .from('moments')
        .insert({ user_id: me, day, back_path: back, front_path: front, caption: caption.trim() || null })
        .select()
        .single();
      if (error) throw error;
      return toMoment(data as Row);
    },

    async mediaUrl(bucket, media: Media) {
      if (typeof media !== 'string' || media.startsWith('file:') || media.startsWith('blob:') || media.startsWith('data:')) return media;
      const { data, error } = await db().storage.from(bucket).createSignedUrl(media, 3600);
      if (error || !data) throw error ?? new Error('signed_url');
      return data.signedUrl;
    },

    async stories() {
      // La base ne renvoie que mes stories et celles de mes amis encore en ligne (moins de 24 h).
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      // Ménage : mes stories expirées sont effacées, photo comprise.
      void (async () => {
        const { data: old } = await db().from('stories').select('id, media_path').eq('user_id', me).lte('created_at', since).limit(50);
        if (!old?.length) return;
        await db().storage.from('stories').remove(old.map((r) => String(r.media_path)));
        await db().from('stories').delete().in('id', old.map((r) => String(r.id)));
      })().catch(() => undefined);
      const { data, error } = await db().from('stories').select('*').gt('created_at', since).order('created_at', { ascending: true }).limit(300);
      if (error) throw error;
      return (data as Row[]).map(toStory);
    },

    async postStory(s) {
      const media = await upload('stories', s.fileUri, 'image/jpeg');
      const { data, error } = await db()
        .from('stories')
        .insert({
          user_id: me,
          kind: s.kind,
          media_path: media,
          caption: s.caption?.trim() || null,
          quest_id: s.kind === 'quest' ? (s.questId ?? null) : null,
          quest_title: s.kind === 'quest' ? (s.questTitle ?? null) : null,
          xp: s.kind === 'quest' ? (s.xp ?? null) : null,
        })
        .select()
        .single();
      if (error) {
        await db().storage.from('stories').remove([media]);
        throw error;
      }
      return toStory(data as Row);
    },

    async deleteStory(id) {
      const { data } = await db().from('stories').select('media_path').eq('id', id).eq('user_id', me).maybeSingle();
      const { error } = await db().from('stories').delete().eq('id', id).eq('user_id', me);
      if (error) throw error;
      if (data?.media_path) await db().storage.from('stories').remove([String(data.media_path)]);
    },

    async block(friendId) {
      const { error } = await db().rpc('block_user', { target: friendId });
      if (error) throw error;
    },

    async profile() {
      const { data, error } = await db().rpc('my_social_profile');
      if (error) throw error;
      return (data ?? { pseudo: null, discoverable: null, minor: null }) as SocialProfile;
    },

    async setPseudo(pseudo) {
      const { data, error } = await db().rpc('set_pseudo', { new_pseudo: pseudo });
      if (error) return { ok: false, error: 'network' as PseudoError };
      const r = data as { ok: boolean; pseudo?: string; error?: PseudoError };
      return r.ok ? { ok: true, pseudo: String(r.pseudo) } : { ok: false, error: r.error ?? 'invalid' };
    },

    async setDiscoverable(visible) {
      const { error } = await db().rpc('set_discoverable', { v: visible });
      if (error) throw error;
    },

    async search(q) {
      const { data, error } = await db().rpc('search_users', { q });
      if (error) throw error;
      return ((data ?? []) as Row[]).map((r): UserResult => ({ id: String(r.id), pseudo: String(r.pseudo), state: r.state as FriendState }));
    },

    async request(userId) {
      const { data, error } = await db().rpc('request_friend', { target: userId });
      if (error) return { ok: false, error: 'network' as RequestError };
      const r = data as { ok: boolean; state?: FriendState; error?: RequestError };
      return r.ok ? { ok: true, state: r.state ?? 'sent' } : { ok: false, error: r.error ?? 'not_found' };
    },

    async cancelRequest(userId) {
      const { error } = await db().rpc('cancel_request', { target: userId });
      if (error) throw error;
    },

    async requests() {
      const { data, error } = await db().rpc('my_requests');
      if (error) throw error;
      return ((data ?? []) as Row[]).map(
        (r): FriendRequest => ({
          id: String(r.id),
          pseudo: (r.pseudo as string | null) ?? null,
          prenom: String(r.prenom ?? ''),
          createdAt: Date.parse(String(r.created_at)),
        }),
      );
    },

    async respond(userId, accept) {
      const { data, error } = await db().rpc('respond_request', { requester: userId, accept });
      if (error) throw error;
      return data === true;
    },

    async duos(day) {
      const { data, error } = await db().rpc('my_duos', { today: day });
      if (error) throw error;
      return ((data ?? []) as Row[])
        .filter((r) => String(r.quest) in DUO_QUESTS)
        .map((r) => ({
          id: String(r.id),
          friendId: String(r.friend_id),
          quest: r.quest as Duo['quest'],
          status: r.status === 'active' ? 'active' : 'pending',
          mine: r.mine === true,
          days: ((r.days as string[] | null) ?? []).map(String),
          meToday: r.me_today === true,
          friendToday: r.friend_today === true,
          word: isDuoWord(r.word) ? r.word : null,
        }));
    },

    async proposeDuo(friendId, quest) {
      const { data, error } = await db().rpc('propose_duo', { target: friendId, quest });
      if (error) return { ok: false, error: 'network' as DuoError };
      const r = data as { ok: boolean; error?: DuoError };
      return r.ok ? { ok: true } : { ok: false, error: r.error ?? 'network' };
    },

    async answerDuo(id, accept) {
      const { data, error } = await db().rpc('answer_duo', { duo: id, accept });
      if (error) throw error;
      return data === true;
    },

    async checkDuo(id, day, word) {
      const { data, error } = await db().rpc('check_duo', { duo: id, day, word });
      if (error) throw error;
      return data === true;
    },

    async leaveDuo(id) {
      const { error } = await db().rpc('leave_duo', { duo: id });
      if (error) throw error;
    },

    async report(r) {
      const { error } = await db()
        .from('reports')
        .insert({
        reporter_id: me,
        target_id: r.targetId,
        message_id: r.messageId ?? null,
        moment_id: r.momentId ?? null,
        story_id: r.storyId ?? null,
        reason: r.reason,
      });
      if (error) throw error;
    },
  };
}
