import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarView, friendAvatar } from '@/components/avatar';
import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { MediaImage, VoiceBubble, takePhoto } from '@/features/social/media';
import { ReportSheet } from '@/features/social/sheets';
import { success, tap, warn } from '@/lib/device';
import { fmtDuration, useSocial, type ChatMessage, type Friend } from '@/lib/social';
import { isMinorProfile, socialPrefs, useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr, locale } from '@/i18n/tr';

const MAX_VOICE_MS = 120000;

const time = (t: number) => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

/** Discussion avec un ami : texte, photo prise sur le moment, note vocale (2 min max). */
export default function Chat() {
  const { id, name, moment } = useLocalSearchParams<{ id: string; name?: string; moment?: string }>();
  // « Lu » : comme sur WhatsApp, qui le coupe ne voit plus celui des autres. Coupé par défaut chez les 15-17 ans.
  const readReceipts = useApp((s) => socialPrefs(s.settings, isMinorProfile(s.profile)).readReceipts);
  const markChatRead = useApp((s) => s.markChatRead);
  const api = useSocial();
  const [friend, setFriend] = useState<Friend>({ id, prenom: name ?? '' });
  const [items, setItems] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<{ messageId?: string } | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(moment ?? null);
  const list = useRef<FlatList<ChatMessage>>(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const rec = useAudioRecorderState(recorder, 200);
  const [recording, setRecording] = useState(false);
  const startedAt = useRef(0);
  const limit = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!api) return;
    let alive = true;
    // Lu de mon côté dans tous les cas ; envoyé au serveur (et donc visible par l'autre) seulement si « Lu » est activé.
    const read = () => {
      markChatRead(id);
      if (readReceipts) void api.markRead(id);
    };
    Promise.all([api.conversation(id), api.friends()])
      .then(([msgs, friends]) => {
        if (!alive) return;
        setItems(msgs);
        const f = friends.find((x) => x.id === id);
        if (f) setFriend(f);
        read();
      })
      .catch(() => alive && setError(tr('Impossible de charger la discussion.')));
    const off = api.subscribe((m) => {
      if (m.from !== id) return;
      setItems((cur) => (cur && !cur.some((x) => x.id === m.id) ? [...cur, m] : cur));
      read();
    });
    return () => {
      alive = false;
      off();
    };
  }, [api, id, readReceipts, markChatRead]);

  const push = async (msg: Parameters<NonNullable<typeof api>['send']>[1]) => {
    if (!api || sending) return;
    setSending(true);
    setError(null);
    try {
      const m = await api.send(id, { ...msg, momentId: replyTo ?? undefined });
      setReplyTo(null);
      setItems((cur) => [...(cur ?? []), m]);
      success();
    } catch {
      warn();
      setError(tr('Message non envoyé. Vérifie ta connexion.'));
    }
    setSending(false);
  };

  const sendText = () => {
    const body = text.trim();
    if (!body) return;
    setText('');
    void push({ kind: 'text', body });
  };

  const sendPhoto = async () => {
    tap();
    const uri = await takePhoto('back');
    if (uri) void push({ kind: 'photo', fileUri: uri, mime: 'image/jpeg' });
  };

  const startVoice = async () => {
    tap();
    const perm = await requestRecordingPermissionsAsync().catch(() => null);
    if (!perm?.granted) {
      setError(tr('Autorise le micro dans les réglages du téléphone pour envoyer une note vocale.'));
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }).catch(() => {});
    await recorder.prepareToRecordAsync();
    recorder.record();
    startedAt.current = Date.now();
    setRecording(true);
    // Limite de 2 minutes par note vocale : envoi automatique.
    limit.current = setTimeout(() => void stopRef.current(true), MAX_VOICE_MS);
  };

  const stopVoice = async (send: boolean) => {
    if (limit.current) clearTimeout(limit.current);
    limit.current = null;
    const ms = Date.now() - startedAt.current;
    await recorder.stop().catch(() => {});
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    setRecording(false);
    if (send && recorder.uri && ms >= 800) {
      void push({ kind: 'voice', fileUri: recorder.uri, mime: Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4', durationMs: Math.min(ms, MAX_VOICE_MS) });
    }
  };
  const stopRef = useRef(stopVoice);
  useEffect(() => {
    stopRef.current = stopVoice;
  });
  useEffect(
    () => () => {
      if (limit.current) clearTimeout(limit.current);
    },
    [],
  );

  const title = friend.prenom || tr('Ami');
  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/amis'))} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <AvatarView config={friendAvatar(friend.pseudo ?? title)} size={40} />
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={st.name}>{title}</Text>
          {friend.demo ? <Text style={st.demo}>{tr('Ami fictif (aperçu)')}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Signaler ou bloquer {0}', title)} onPress={() => setReport({})} style={st.round}>
          <Glyph name="flag" size={20} color={colors.ink} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {items == null ? (
          <ActivityIndicator style={{ flex: 1 }} color={colors.brand} />
        ) : (
          <FlatList
            ref={list}
            data={items}
            keyExtractor={(m) => m.id}
            contentContainerStyle={st.list}
            onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={<Text style={st.empty}>{tr('Dis bonjour à {0}. Texte, photo ou note vocale : tout reste entre vous.', title)}</Text>}
            renderItem={({ item: m }) => {
              const mine = m.from === api?.me;
              return (
                <Pressable
                  onLongPress={() => !mine && setReport({ messageId: m.id })}
                  accessibilityHint={!mine ? tr('Appui long pour signaler') : undefined}
                  style={[st.row, mine ? st.rowMine : null]}
                >
                  <View style={[st.bubble, mine ? st.mine : st.theirs, m.kind === 'photo' && { padding: 4 }]}>
                    {m.momentId ? <Text style={[st.ref, mine && { color: 'rgba(255,255,255,0.8)' }]}>{tr('En réponse à un moment')}</Text> : null}
                    {m.storyId ? <Text style={[st.ref, mine && { color: 'rgba(255,255,255,0.8)' }]}>{tr('En réponse à une story')}</Text> : null}
                    {m.kind === 'photo' && m.media != null ? (
                      <MediaImage api={api} bucket="chat" media={m.media} style={st.photo} label={mine ? tr('Photo envoyée') : tr('Photo de {0}', title)} />
                    ) : null}
                    {m.kind === 'voice' && m.media != null ? <VoiceBubble api={api} media={m.media} durationMs={m.durationMs} mine={mine} /> : null}
                    {m.body ? <Text style={[st.text, mine && { color: colors.white }, m.kind === 'photo' && { padding: 8 }]}>{m.body}</Text> : null}
                  </View>
                  <Text style={st.time}>
                    {time(m.createdAt)}
                    {mine && m.readAt && readReceipts ? tr(' · Lu') : ''}
                  </Text>
                </Pressable>
              );
            }}
          />
        )}

        {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}
        {replyTo ? (
          <View style={st.replying}>
            <Glyph name="camera" size={16} color={colors.brand} />
            <Text style={[st.text, { flex: 1 }]}>{tr('Tu réponds à son moment du jour')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Annuler la réponse')} onPress={() => setReplyTo(null)} hitSlop={8}>
              <Glyph name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>
        ) : null}

        {recording ? (
          <View style={st.composer}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Annuler la note vocale')} onPress={() => void stopVoice(false)} style={st.tool}>
              <Glyph name="close" size={22} color={colors.ink} />
            </Pressable>
            <View style={st.recBar} accessibilityLabel={tr('Enregistrement en cours, {0} sur 2 minutes', fmtDuration(rec.durationMillis))}>
              <View style={st.recDot} />
              <Text style={[st.recText, { fontVariant: ['tabular-nums'] }]} numberOfLines={1}>
                {fmtDuration(rec.durationMillis)} / 2:00
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Envoyer la note vocale')} onPress={() => void stopVoice(true)} style={[st.send, { backgroundColor: colors.brand }]}>
              <Glyph name="send" size={20} color={colors.white} />
            </Pressable>
          </View>
        ) : (
          <View style={st.composer}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Prendre une photo')} onPress={sendPhoto} disabled={sending} style={st.tool}>
              <Glyph name="camera" size={22} color={colors.ink} />
            </Pressable>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={tr('Message')}
              placeholderTextColor="#8E8C88"
              multiline
              {...(Platform.OS === 'web' ? { numberOfLines: 1 } : null)}
              maxLength={2000}
              accessibilityLabel={tr('Message à {0}', title)}
              style={st.input}
            />
            {text.trim() ? (
              <Pressable accessibilityRole="button" accessibilityLabel={tr('Envoyer')} onPress={sendText} disabled={sending} style={st.send}>
                <Glyph name="send" size={20} color={colors.white} />
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel={tr('Enregistrer une note vocale')} onPress={startVoice} disabled={sending} style={st.send}>
                <Glyph name="mic" size={20} color={colors.white} />
              </Pressable>
            )}
          </View>
        )}
      </KeyboardAvoidingView>

      {api ? (
        <ReportSheet
          api={api}
          friend={friend}
          target={report?.messageId ? { messageId: report.messageId } : null}
          visible={!!report}
          onClose={() => setReport(null)}
          onBlocked={() => {
            setReport(null);
            router.replace('/amis');
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.lg, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  demo: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  list: { padding: space.lg, gap: 10, flexGrow: 1 },
  empty: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center', marginTop: 40 },
  row: { alignItems: 'flex-start', maxWidth: '82%' },
  rowMine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { borderRadius: 22, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: colors.brand, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.white, borderBottomLeftRadius: 6 },
  ref: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, marginBottom: 4 },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.ink },
  photo: { width: 220, height: 280, borderRadius: 18 },
  time: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginTop: 3, marginHorizontal: 6 },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger, paddingHorizontal: space.lg, paddingBottom: 6 },
  replying: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: space.lg, padding: 10, borderRadius: 14, backgroundColor: colors.brandSoft },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: space.md, paddingVertical: 8 },
  tool: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, maxHeight: 140, borderRadius: 24, backgroundColor: colors.white, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 13, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  recBar: { flex: 1, minHeight: 48, borderRadius: 24, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger },
  recText: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
});
