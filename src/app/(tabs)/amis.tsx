import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FriendPic, ProfilePic } from '@/components/profilePic';
import { Glyph } from '@/components/brand';
import { TAB_BAR_SPACE } from '@/components/tabbar';
import { MediaImage } from '@/features/social/media';
import { InviteSheet, ReportSheet } from '@/features/social/sheets';
import { DuoCard } from '@/features/duo/DuoCard';
import { syncDuos } from '@/features/duo/sync';
import { StoriesRow } from '@/features/social/StoriesRow';
import { success, tap } from '@/lib/device';
import { localDay } from '@/lib/progression';
import {
  groupStories,
  preview,
  useSocial,
  type Story,
  type ChatMessage,
  type Friend,
  type FriendRequest,
  type Moment,
  type SocialApi,
  type TodayMoments,
} from '@/lib/social';
import { isMinorProfile, socialPrefs, useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr, locale } from '@/i18n/tr';

const ago = (t: number) => {
  const min = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (min < 1) return tr('à l’instant');
  if (min < 60) return tr('il y a {0} min', min);
  const h = Math.round(min / 60);
  return h < 24 ? tr('il y a {0} h', h) : new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
};

/** Un moment d'ami : la photo de ce qu'il fait, son selfie en médaillon (touche pour inverser). */
function MomentCard({ api, m, friend, onReport }: { api: SocialApi; m: Moment; friend: Friend; onReport: () => void }) {
  const [swap, setSwap] = useState(false);
  const big = swap ? m.front : m.back;
  const small = swap ? m.back : m.front;
  return (
    <View style={st.moment}>
      <View style={st.momentHead}>
        <FriendPic friend={friend} size={36} />
        <View style={{ flex: 1 }}>
          <Text style={st.name}>{friend.prenom}</Text>
          <Text style={st.meta}>{ago(m.createdAt)}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Signaler le moment de {0}', friend.prenom)} onPress={onReport} style={st.smallBtn} hitSlop={4}>
          <Glyph name="flag" size={18} color={colors.muted} />
        </Pressable>
      </View>
      <View>
        <MediaImage api={api} bucket="moments" media={big} style={st.momentBig} label={swap ? tr('Selfie de {0}', friend.prenom) : tr('Ce que fait {0}', friend.prenom)} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Inverser les deux photos')}
          onPress={() => (tap(), setSwap((v) => !v))}
          style={st.inset}
        >
          <MediaImage api={api} bucket="moments" media={small} style={StyleSheet.absoluteFill} label="" />
        </Pressable>
      </View>
      {m.caption ? <Text style={st.caption}>{m.caption}</Text> : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/chat/[id]', params: { id: friend.id, name: friend.prenom, moment: m.id } })}
        style={st.reply}
      >
        <Glyph name="chat" size={18} color={colors.ink} />
        <Text style={st.replyText}>{tr('Répondre à {0}', friend.prenom)}</Text>
      </Pressable>
    </View>
  );
}

/**
 * Amis : le moment photo du jour (façon BeReal) et les discussions. Pas de recherche ni de profil
 * public : on s'ajoute par code. Les moments des amis s'ouvrent après avoir posté le sien.
 */
export default function Amis() {
  const api = useSocial();
  const setCachedFriends = useApp((s) => s.setFriends);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [inbox, setInbox] = useState<Record<string, ChatMessage>>({});
  const [today, setToday] = useState<TodayMoments | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [invite, setInvite] = useState(false);
  const [report, setReport] = useState<{ friend: Friend; momentId?: string } | null>(null);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [pseudo, setPseudo] = useState<string | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const seen = useApp((s) => s.seenStories);
  const chatReadAt = useApp((s) => s.chatReadAt);
  const storiesOn = useApp((s) => socialPrefs(s.settings, isMinorProfile(s.profile)).stories);

  const load = useCallback(async () => {
    if (!api) return;
    setLoading(true);
    try {
      const [f, i, t, r, p, sto] = await Promise.all([
        api.friends(),
        api.inbox(),
        api.today(localDay()),
        api.requests(),
        api.profile(),
        storiesOn ? api.stories().catch(() => [] as Story[]) : Promise.resolve([] as Story[]),
      ]);
      setStories(sto);
      setFriends(f);
      setRequests(r);
      setPseudo(p.pseudo);
      setInbox(i);
      setToday(t);
      setFailed(false);
      setCachedFriends(f);
      void syncDuos(api);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, [api, setCachedFriends, storiesOn]);

  useFocusEffect(
    useCallback(() => {
      void load();
      if (!api) return;
      return api.subscribe(() => void load());
    }, [api, load]),
  );

  const byId = new Map(friends.map((f) => [f.id, f]));
  const storyGroups = api && storiesOn ? groupStories(stories, api.me, friends, seen) : null;
  const chats = [...friends].sort((a, b) => (inbox[b.id]?.createdAt ?? 0) - (inbox[a.id]?.createdAt ?? 0));

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE, paddingHorizontal: space.lg, gap: space.lg }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={st.head}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={st.title}>{tr('Amis')}</Text>
            <Text style={st.sub}>{pseudo ? `@${pseudo}` : tr('Ton moment du jour et tes discussions')}</Text>
          </View>
          {api ? (
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Ajouter un ami')} onPress={() => (tap(), setInvite(true))} style={st.addBtn}>
              <Glyph name="userPlus" size={22} color={colors.white} />
            </Pressable>
          ) : null}
        </View>

        {!api ? (
          <View style={st.card}>
            <Text style={st.cardTitle}>{tr('Les amis demandent un compte')}</Text>
            <Text style={st.text}>{tr('Connecte ton compte Liberate pour ajouter des amis avec un code, partager ton moment du jour et discuter.')}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/reglages')} style={st.primary}>
              <Text style={st.primaryText}>{tr('Ouvrir les réglages')}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {api.mode === 'demo' ? (
              <View style={st.demoBanner}>
                <Text style={st.demoText}>{tr('Aperçu : Léa, Yanis et Inès sont des amis fictifs. Rien n’est envoyé.')}</Text>
              </View>
            ) : null}
            {storyGroups ? <StoriesRow mine={storyGroups.mine} friends={storyGroups.friends} /> : null}
            {failed ? <Text style={[st.text, { color: colors.danger }]}>{tr('Impossible de charger. Tire vers le bas pour réessayer.')}</Text> : null}

            {/* Demandes d'amis reçues par recherche */}
            {requests.length > 0 ? (
              <View style={st.card}>
                <Text accessibilityRole="header" style={st.cardTitle}>
                  {requests.length > 1 ? tr('{0} demandes d’amis', requests.length) : tr('Une demande d’ami')}
                </Text>
                {requests.map((r) => {
                  const who = r.prenom || (r.pseudo ? `@${r.pseudo}` : tr('Quelqu’un'));
                  const answer = async (accept: boolean) => {
                    tap();
                    setRequests((cur) => cur.filter((x) => x.id !== r.id));
                    const ok = await api.respond(r.id, accept).catch(() => false);
                    if (ok && accept) success();
                    void load();
                  };
                  return (
                    <View key={r.id} style={st.requestRow}>
                      <View style={st.row}>
                        <ProfilePic name={r.prenom || r.pseudo} size={44} />
                        <View style={{ flex: 1 }}>
                          <Text style={st.name} numberOfLines={1}>{who}</Text>
                          <Text style={st.meta} numberOfLines={1}>{r.pseudo ? `@${r.pseudo} · ` : ''}{ago(r.createdAt)}</Text>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={tr('Signaler ou bloquer {0}', who)}
                          onPress={() => setReport({ friend: { id: r.id, prenom: who } })}
                          style={st.smallBtn}
                        >
                          <Glyph name="flag" size={18} color={colors.muted} />
                        </Pressable>
                      </View>
                      <View style={st.row}>
                        <Pressable accessibilityRole="button" accessibilityLabel={tr('Refuser la demande de {0}', who)} onPress={() => void answer(false)} style={[st.answer, { backgroundColor: colors.field }]}>
                          <Text style={[st.answerText, { color: colors.ink }]}>{tr('Refuser')}</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={tr('Accepter la demande de {0}', who)} onPress={() => void answer(true)} style={st.answer}>
                          <Text style={st.answerText}>{tr('Accepter')}</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
                <Text style={st.meta}>{tr('Refuser ne prévient pas la personne.')}</Text>
              </View>
            ) : null}

            <DuoCard />

            {/* Moment du jour */}
            {today && !today.mine ? (
              <View style={[st.card, { backgroundColor: colors.dark }]}>
                <View style={st.row}>
                  <Glyph name="camera" size={22} color={colors.white} />
                  <Text style={[st.cardTitle, { color: colors.white }]}>{tr('Ton moment du jour')}</Text>
                </View>
                <Text style={[st.text, { color: 'rgba(255,255,255,0.85)' }]}>{tr('Une photo de ce que tu fais, un selfie, pas de filtre. Tu verras ceux de tes amis après avoir posté le tien.')}</Text>
                {today.postedCount > 0 ? (
                  <View style={st.locked} accessibilityLabel={tr('{0} ami{1} déjà posté', today.postedCount, today.postedCount > 1 ? tr('s ont') : ' a')}>
                    {Array.from({ length: Math.min(3, today.postedCount) }, (_, i) => (
                      <View key={i} style={[st.blurTile, { transform: [{ rotate: `${(i - 1) * 6}deg` }] }]}>
                        <Glyph name="lock" size={18} color="rgba(255,255,255,0.7)" />
                      </View>
                    ))}
                    <Text style={[st.meta, { color: 'rgba(255,255,255,0.8)', flex: 1 }]}>{tr('{0} ami{1} déjà posté', today.postedCount, today.postedCount > 1 ? tr('s ont') : ' a')}</Text>
                  </View>
                ) : null}
                <Pressable accessibilityRole="button" onPress={() => router.push('/moment')} style={[st.primary, { backgroundColor: colors.white }]}>
                  <Text style={[st.primaryText, { color: colors.onPastel }]}>{tr('Prendre mon moment')}</Text>
                </Pressable>
              </View>
            ) : null}

            {today?.mine ? (
              <View style={st.mineRow}>
                <View>
                  <MediaImage api={api} bucket="moments" media={today.mine.back} style={st.mineThumb} label={tr('Ton moment du jour')} />
                  <View style={st.mineInset}>
                    <MediaImage api={api} bucket="moments" media={today.mine.front} style={StyleSheet.absoluteFill} label="" />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.cardTitle}>{tr('Ton moment est posté')}</Text>
                  <Text style={st.meta}>{today.mine.caption ?? tr('Sans légende')} · {ago(today.mine.createdAt)}</Text>
                </View>
              </View>
            ) : null}

            {today?.mine && today.friends.length === 0 ? (
              <Text style={st.text}>{tr('Aucun ami n’a encore posté aujourd’hui. Leurs moments apparaîtront ici.')}</Text>
            ) : null}
            {today?.friends.map((m) => {
              const f = byId.get(m.userId);
              return f ? <MomentCard key={m.id} api={api} m={m} friend={f} onReport={() => setReport({ friend: f, momentId: m.id })} /> : null;
            })}

            {/* Discussions */}
            <Text accessibilityRole="header" style={st.section}>{tr('Discussions')}</Text>
            {friends.length === 0 && !loading ? (
              <View style={st.card}>
                <Text style={st.cardTitle}>{tr('Ajoute ton premier ami')}</Text>
                <Text style={st.text}>{tr('Cherche son pseudo, ou échangez vos codes. Seuls tes amis peuvent t’écrire.')}</Text>
                <Pressable accessibilityRole="button" onPress={() => setInvite(true)} style={st.primary}>
                  <Text style={st.primaryText}>{tr('Ajouter un ami')}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={st.list}>
                {chats.map((f, i) => {
                  const last = inbox[f.id];
                  const unread = !!last && last.from === f.id && !last.readAt && last.createdAt > (chatReadAt[f.id] ?? 0);
                  return (
                    <Pressable
                      key={f.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${f.prenom}${unread ? tr(', nouveau message') : ''}${last ? `, ${preview(last)}` : ''}`}
                      onPress={() => router.push({ pathname: '/chat/[id]', params: { id: f.id, name: f.prenom } })}
                      style={[st.chatRow, i > 0 && st.chatSep]}
                    >
                      <FriendPic friend={f} size={48} badge />
                      <View style={{ flex: 1 }}>
                        <View style={st.row}>
                          <Text style={[st.name, { flex: 1 }]} numberOfLines={1}>{f.prenom}</Text>
                          {last ? <Text style={st.meta}>{ago(last.createdAt)}</Text> : null}
                        </View>
                        <Text style={[st.preview, unread && { color: colors.ink, fontFamily: fonts.semibold }]} numberOfLines={1}>
                          {last ? `${last.from === api.me ? tr('Toi : ') : ''}${preview(last)}` : tr('Dis bonjour')}
                        </Text>
                      </View>
                      {unread ? <View style={st.unread} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            )}
            <Text style={st.note}>{tr('Tes moments et messages ne sont visibles que par tes amis. Appui long sur un message pour le signaler.')}</Text>
          </>
        )}
      </ScrollView>

      {api ? <InviteSheet api={api} visible={invite} onClose={() => setInvite(false)} onAdded={() => void load()} /> : null}
      {api && report ? (
        <ReportSheet
          api={api}
          friend={report.friend}
          target={report.momentId ? { momentId: report.momentId } : null}
          visible
          onClose={() => setReport(null)}
          onBlocked={() => {
            setReport(null);
            void load();
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingTop: space.md, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
  addBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 28, padding: 20, gap: 12 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primary: { minHeight: 52, borderRadius: 999, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  demoBanner: { backgroundColor: colors.brandSoft, borderRadius: 16, padding: 12 },
  demoText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: colors.accent },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  blurTile: { width: 44, height: 56, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  mineRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 24, padding: 12 },
  mineThumb: { width: 72, height: 96, borderRadius: 14 },
  mineInset: { position: 'absolute', top: 6, left: 6, width: 26, height: 34, borderRadius: 7, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.white },
  moment: { backgroundColor: colors.surface, borderRadius: 28, padding: 12, gap: 10 },
  momentHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  smallBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  momentBig: { width: '100%', aspectRatio: 3 / 4, borderRadius: 20 },
  inset: { position: 'absolute', top: 12, left: 12, width: '30%', aspectRatio: 3 / 4, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: colors.white },
  caption: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink, paddingHorizontal: 4 },
  reply: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, backgroundColor: colors.field },
  replyText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  section: { fontFamily: fonts.semibold, fontSize: 20, color: colors.ink, marginTop: space.sm },
  list: { backgroundColor: colors.surface, borderRadius: 28, paddingHorizontal: 14 },
  chatRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 72 },
  chatSep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  preview: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  unread: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.brand },
  requestRow: { gap: 10, paddingVertical: 4 },
  answer: { flex: 1, minHeight: 44, borderRadius: 999, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  answerText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center' },
});
