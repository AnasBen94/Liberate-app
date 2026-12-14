import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarView, friendAvatar, useMyAvatar } from '@/components/avatar';
import { Glyph } from '@/components/brand';
import { MediaImage } from '@/features/social/media';
import { ReportSheet } from '@/features/social/sheets';
import { tr } from '@/i18n/tr';
import { track } from '@/lib/analytics';
import { success, tap, warn } from '@/lib/device';
import { firstUnseen, groupStories, useSocial, type Friend, type Story, type StoryGroup } from '@/lib/social';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

const DURATION = 5000;

/** Réactions qui encouragent à agir, pas à comparer : elles arrivent dans la discussion privée. */
const REACTIONS = [
  { emoji: '👏', text: 'Bravo !' },
  { emoji: '🙋', text: 'Je viens la prochaine fois' },
  { emoji: '🔥', text: 'Motivé' },
];

const ago = (t: number) => {
  const min = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (min < 60) return tr('il y a {0} min', Math.max(1, min));
  return tr('il y a {0} h', Math.round(min / 60));
};

/**
 * Lecteur de stories plein écran : 5 secondes par story, toucher à gauche pour revenir, à droite pour
 * avancer, appui long pour mettre en pause. À la fin : « Tu es à jour », pas de défilement sans fin.
 */
export default function StoryViewer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const api = useSocial();
  const seen = useApp((s) => s.seenStories);
  const markSeen = useApp((s) => s.markStoriesSeen);
  const myAvatar = useMyAvatar();
  const [groups, setGroups] = useState<StoryGroup[] | null>(null);
  const [gi, setGi] = useState(0);
  const [si, setSi] = useState(0);
  const [done, setDone] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reply, setReply] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [report, setReport] = useState<{ friend: Friend; storyId: string } | null>(null);
  const [progress] = useState(() => new Animated.Value(0));
  const value = useRef(0);
  const seenAtOpen = useRef(seen);

  useEffect(() => {
    const sub = progress.addListener(({ value: v }) => {
      value.current = v;
    });
    return () => progress.removeListener(sub);
  }, [progress]);

  // Chargement : seulement ma story (« me »), ou les stories de mes amis à partir de la personne touchée.
  useEffect(() => {
    if (!api) return;
    let alive = true;
    void (async () => {
      try {
        const [all, friends] = await Promise.all([api.stories(), api.friends()]);
        const g = groupStories(all, api.me, friends, seenAtOpen.current);
        if (!alive) return;
        if (id === 'me') {
          setGroups(g.mine ? [g.mine] : []);
        } else {
          const start = Math.max(0, g.friends.findIndex((x) => x.userId === id));
          const list = g.friends.slice(start);
          setGroups(list);
          if (list[0]) setSi(firstUnseen(list[0], seenAtOpen.current));
        }
      } catch {
        if (alive) setGroups([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [api, id]);

  const group = groups?.[gi];
  const story: Story | undefined = group?.stories[si];
  const mine = !!api && group?.userId === api.me;

  const next = useCallback(() => {
    if (!groups) return;
    setSent(null);
    const g = groups[gi];
    if (g && si < g.stories.length - 1) setSi(si + 1);
    else if (gi < groups.length - 1) {
      setGi(gi + 1);
      setSi(firstUnseen(groups[gi + 1], seenAtOpen.current));
    } else setDone(true);
  }, [groups, gi, si]);

  const prev = () => {
    setSent(null);
    if (si > 0) setSi(si - 1);
    else if (gi > 0 && groups) {
      setGi(gi - 1);
      setSi(groups[gi - 1].stories.length - 1);
    }
  };

  // Vue, puis minuteur de 5 secondes (en pause pendant la réponse ou un appui long).
  useEffect(() => {
    if (!story) return;
    markSeen([story.id]);
    track('story_viewed', { kind: story.kind });
  }, [story, markSeen]);

  useEffect(() => {
    progress.setValue(0);
  }, [gi, si, progress]);

  useEffect(() => {
    if (!story || done || paused || report) return;
    const left = DURATION * (1 - value.current);
    const anim = Animated.timing(progress, { toValue: 1, duration: Math.max(200, left), easing: Easing.linear, useNativeDriver: false });
    anim.start(({ finished }) => finished && next());
    return () => anim.stop();
  }, [story, done, paused, report, progress, next]);


  const send = async (text: string) => {
    if (!api || !group || !story || !text.trim()) return;
    tap();
    try {
      await api.send(group.userId, { kind: 'text', body: text.trim().slice(0, 500), storyId: story.id });
      success();
      setReply('');
      setSent(tr('Envoyé à {0}', group.friend?.prenom ?? ''));
    } catch {
      warn();
      setSent(tr('Message non envoyé. Vérifie ta connexion.'));
    }
  };

  const remove = async () => {
    if (!api || !story) return;
    tap();
    await api.deleteStory(story.id).catch(() => undefined);
    const rest = group!.stories.filter((s) => s.id !== story.id);
    if (!rest.length) router.back();
    else {
      setGroups([{ ...group!, stories: rest }]);
      setSi(Math.min(si, rest.length - 1));
    }
  };

  const bars = useMemo(() => group?.stories.map((s) => s.id) ?? [], [group]);

  if (!api || groups === null) {
    return (
      <View style={[st.safe, st.center]}>
        <ActivityIndicator color={colors.white} />
      </View>
    );
  }

  // Fin : on ne relance pas d'autres contenus, on renvoie vers la vraie vie.
  if (done || !groups.length || !story || !group) {
    return (
      <SafeAreaView style={[st.safe, st.center, { padding: space.xl, gap: space.lg }]}>
        <Glyph name="check" size={48} color={colors.white} />
        <Text style={st.endTitle}>{groups.length ? tr('Tu es à jour') : tr('Aucune story pour l’instant')}</Text>
        <Text style={st.endText}>{tr('Tu as vu tout ce que tes amis ont partagé. Va vivre ta journée.')}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/(tabs)')} style={st.endBtn}>
          <Text style={st.endBtnText}>{tr('Voir mes quêtes')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ padding: 12 }}>
          <Text style={[st.endText, { textDecorationLine: 'underline' }]}>{tr('Fermer')}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const name = mine ? tr('Toi') : (group.friend?.prenom ?? '');
  return (
    <View style={st.safe}>
      <MediaImage api={api} bucket="stories" media={story.media} style={StyleSheet.absoluteFill} label={story.caption ?? tr('Story de {0}', name)} />
      <View style={st.shade} pointerEvents="none" />

      {/* Zones de toucher : gauche pour revenir, droite pour avancer, appui long pour la pause. */}
      <View style={StyleSheet.absoluteFill}>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Story précédente')} style={{ flex: 1 }} onPress={prev} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Story suivante')} style={{ flex: 2 }} onPress={next} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
        </View>
      </View>

      <SafeAreaView edges={['top']} style={st.top} pointerEvents="box-none">
        <View style={st.bars}>
          {bars.map((b, i) => (
            <View key={b} style={st.bar}>
              {i < si ? <View style={[st.fill, { width: '100%' }]} /> : null}
              {i === si ? <Animated.View style={[st.fill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} /> : null}
            </View>
          ))}
        </View>
        <View style={st.head}>
          <AvatarView config={mine ? myAvatar.config : friendAvatar(group.friend?.pseudo ?? name)} size={36} />
          <View style={{ flex: 1 }}>
            <Text style={st.name}>{name}</Text>
            <Text style={st.meta}>{ago(story.createdAt)}</Text>
          </View>
          {mine ? (
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Supprimer cette story')} onPress={() => void remove()} style={st.icon}>
              <Glyph name="trash" size={20} color={colors.white} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Signaler la story de {0}', name)}
              onPress={() => group.friend && setReport({ friend: group.friend, storyId: story.id })}
              style={st.icon}
            >
              <Glyph name="flag" size={20} color={colors.white} />
            </Pressable>
          )}
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={() => router.back()} style={st.icon}>
            <Glyph name="close" size={22} color={colors.white} />
          </Pressable>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.bottomWrap} pointerEvents="box-none">
        <SafeAreaView edges={['bottom']} style={st.bottom} pointerEvents="box-none">
          {story.kind === 'quest' && story.questTitle ? (
            <View style={st.questTag}>
              <Glyph name="trophy" size={16} color={colors.white} />
              <Text style={st.questText} numberOfLines={1}>
                {tr('Quête validée · {0}', story.questTitle)}{story.xp ? ` · +${story.xp} XP` : ''}
              </Text>
            </View>
          ) : null}
          {story.caption ? <Text style={st.caption}>{story.caption}</Text> : null}
          {sent ? <Text style={st.sent}>{sent}</Text> : null}
          {!mine ? (
            <>
              <View style={st.reactions}>
                {REACTIONS.map((r) => (
                  <Pressable key={r.text} accessibilityRole="button" accessibilityLabel={tr(r.text)} onPress={() => void send(`${r.emoji} ${tr(r.text)}`)} style={st.chip}>
                    <Text style={st.chipText}>{r.emoji} {tr(r.text)}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={st.replyRow}>
                <TextInput
                  value={reply}
                  onChangeText={setReply}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  placeholder={tr('Répondre à {0}…', name)}
                  placeholderTextColor="rgba(255,255,255,0.7)"
                  style={st.input}
                  maxLength={500}
                  returnKeyType="send"
                  onSubmitEditing={() => void send(reply)}
                  accessibilityLabel={tr('Répondre à {0}', name)}
                />
                <Pressable accessibilityRole="button" accessibilityLabel={tr('Envoyer')} onPress={() => void send(reply)} style={st.sendBtn} disabled={!reply.trim()}>
                  <Glyph name="send" size={18} color={colors.ink} />
                </Pressable>
              </View>
            </>
          ) : null}
        </SafeAreaView>
      </KeyboardAvoidingView>

      {report ? (
        <ReportSheet
          api={api}
          friend={report.friend}
          target={{ storyId: report.storyId }}
          visible
          onClose={() => setReport(null)}
          onBlocked={() => {
            setReport(null);
            router.back();
          }}
        />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  center: { alignItems: 'center', justifyContent: 'center' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.18)' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 10 },
  bars: { flexDirection: 'row', gap: 4, paddingTop: 8 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  fill: { height: 3, backgroundColor: colors.white },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10 },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bottomWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bottom: { paddingHorizontal: 14, paddingBottom: 10, gap: 10 },
  questTag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1F9D57', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
  questText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white, flexShrink: 1 },
  caption: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.white, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 },
  sent: { fontFamily: fonts.medium, fontSize: 13, color: colors.white },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, borderRadius: 999, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  replyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minHeight: 46, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', paddingHorizontal: 16, color: colors.white, fontFamily: fonts.regular, fontSize: 15 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  endTitle: { fontFamily: fonts.bold, fontSize: 26, color: colors.white, textAlign: 'center' },
  endText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  endBtn: { minHeight: 52, borderRadius: 999, backgroundColor: colors.white, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
  endBtnText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
});
