import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { Button, Txt } from '@/components/ui';
import { FREE_CHAT_PER_DAY, aiIsLive, askCoach, readAsBase64, readDocument, type ChatMsg, type CoachContext, type PickedFile } from '@/lib/ai';
import { track } from '@/lib/analytics';
import { paywallEnabled } from '@/lib/purchases';
import { success, tap } from '@/lib/device';
import { ImportError, WEEKDAYS, weekPlan, weekdayOf, type DocKind, type ImportResult, type WeekDay } from '@/lib/organizer';
import { GOALS, fmtTime } from '@/lib/profile';
import { questsFor } from '@/lib/quests';
import { useApp } from '@/store/app';
import { colors, fonts, radius, space } from '@/theme';
import { tr } from '@/i18n/tr';

const MAX_BASE64 = 14_000_000;
const uid = () => Math.random().toString(36).slice(2, 10);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const KIND_LABEL: Record<DocKind, string> = { programme: tr('programme de muscu'), 'emploi-du-temps': tr('emploi du temps') };

const SUGGESTIONS = [tr('Organise ma semaine'), tr('C\'est quoi ma séance aujourd\'hui ?'), tr('Quelles sont mes quêtes ?')];

export default function Coach() {
  const params = useLocalSearchParams<{ import?: string }>();
  const insets = useSafeAreaInsets();
  const s = useApp();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState<null | 'reply' | 'read'>(null);
  const [sheet, setSheet] = useState<null | 'kind' | DocKind>(params.import ? 'kind' : null);
  const [pending, setPending] = useState<string | null>(null); // id du message d'import en attente de validation
  const scroll = useRef<ScrollViewInstance>(null);

  const week = useMemo(
    () => (s.plan ? weekPlan({ program: s.program, timetable: s.timetable, seances: s.plan.seances }) : []),
    [s.plan, s.program, s.timetable],
  );
  const left = s.premium || !paywallEnabled ? Infinity : Math.max(0, FREE_CHAT_PER_DAY - (s.chatUsed.day === s.day ? s.chatUsed.count : 0));

  useEffect(() => {
    const id = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(id);
  }, [s.chat.length, busy]);

  const say = (text: string, card?: ChatMsg['card']) => {
    const m: ChatMsg = { id: uid(), role: 'assistant', text, at: new Date().toISOString(), card };
    s.pushChat(m);
    return m;
  };

  const context = (): CoachContext => ({
    prenom: s.profile.prenom,
    goals: s.profile.goals.map((g) => GOALS.find((x) => x.id === g)?.label ?? g),
    activites: s.profile.activites,
    ecole: s.profile.ecole || undefined,
    salle: s.profile.salle.nom || undefined,
    plan: s.plan ? { kcal: s.profile.goals.includes('nutri') ? s.plan.kcal : undefined, seances: s.plan.seances, sommeilH: s.plan.sommeilH, coucher: fmtTime(s.plan.coucher) } : undefined,
    quetesDuJour: s.plan
      ? questsFor(s.profile, s.plan, s.todayPlans(), { program: s.program, timetable: s.timetable }).filter((q) => !s.done.includes(q.id)).map((q) => q.title)
      : [],
    semaine: week.length && (s.program || s.timetable)
      ? week.map((w) => `${w.day}: ${w.blocks.map((b) => `${fmtTime(b.start)}-${fmtTime(b.end)} ${b.label}`).join(', ') || 'libre'}${w.session ? tr(' | séance {0} à {1}', w.session.name, fmtTime(w.session.at)) : ''}`).join('\n')
      : undefined,
  });

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    if (/^import/i.test(t)) {
      setSheet('kind');
      return;
    }
    if (left <= 0) return;
    setInput('');
    const user: ChatMsg = { id: uid(), role: 'user', text: t, at: new Date().toISOString() };
    s.pushChat(user);
    s.markChatUsed();
    track('coach_message', { live: aiIsLive });
    setBusy('reply');
    const reply = await askCoach([...useApp.getState().chat], context(), { program: s.program, timetable: s.timetable, seances: s.plan?.seances ?? 3 });
    setBusy(null);
    say(reply, /semaine|organis|planning/i.test(t) && (s.program || s.timetable) ? { type: 'week' } : undefined);
  };

  const pick = async (kind: DocKind, source: 'camera' | 'photo' | 'pdf') => {
    setSheet(null);
    let file: PickedFile | null = null;
    try {
      if (source === 'pdf') {
        const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, base64: true });
        if (r.canceled) return;
        const a = r.assets[0];
        file = { name: a.name, mediaType: 'application/pdf', base64: await readAsBase64(a.uri, a.base64) };
      } else {
        if (source === 'camera') {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            say(tr('Je n\'ai pas accès à l\'appareil photo. Tu peux l\'autoriser dans les réglages, ou choisir une photo existante.'));
            return;
          }
        }
        const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.7 };
        const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
        if (r.canceled) return;
        const a = r.assets[0];
        file = { name: a.fileName ?? 'photo', mediaType: a.mimeType ?? 'image/jpeg', base64: await readAsBase64(a.uri, a.base64) };
      }
    } catch {
      say(tr('Je n\'ai pas réussi à ouvrir ce fichier. Réessaie avec une autre photo ou un autre PDF.'));
      return;
    }
    if (!file) return;
    if (file.base64.length > MAX_BASE64) {
      say(tr('Ce fichier est trop lourd (10 Mo maximum). Une capture d’écran ou une photo suffit.'));
      return;
    }
    s.pushChat({ id: uid(), role: 'user', text: tr('Pièce jointe : {0} ({1})', file.name, KIND_LABEL[kind]), at: new Date().toISOString() });
    track('ai_import_started', { kind, type: file.mediaType });
    setBusy('read');
    try {
      const result = await readDocument(file, kind);
      setBusy(null);
      const m = say(introFor(result), { type: 'import', result });
      setPending(m.id);
    } catch (e) {
      setBusy(null);
      say(e instanceof ImportError ? e.message : tr('La lecture n\'a pas abouti. Réessaie dans un instant.'));
    }
  };

  const apply = (result: ImportResult) => {
    s.applyImport(result);
    setPending(null);
    success();
    const st = useApp.getState();
    const w = st.plan ? weekPlan({ program: st.program, timetable: st.timetable, seances: st.plan.seances }) : [];
    const today = w.find((x) => x.day === weekdayOf());
    say(
      tr('C\'est noté. J\'ai organisé ta semaine{0}.{1}{2}{3}', st.timetable ? tr(' autour de ton emploi du temps') : '', today?.session ? tr(' Aujourd\'hui : {0} à {1}.', today.session.name, fmtTime(today.session.at)) : '', !st.program ? tr(' Envoie aussi ton programme de muscu pour que je détaille chaque séance.') : '', !st.timetable ? tr(' Envoie aussi ton emploi du temps pour que je trouve tes créneaux libres.') : ''),
      { type: 'week' },
    );
  };

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={() => router.back()} style={st.close}>
          <Glyph name="back" size={20} />
        </Pressable>
        <View style={st.avatar}><Glyph name="spark" size={18} color={colors.white} /></View>
        <View style={{ flex: 1 }}>
          <Txt v="h3">{tr('Coach Liberate')}</Txt>
          <Txt v="caption">{aiIsLive ? tr('Lit tes programmes et emplois du temps') : tr('Aperçu : lectures et réponses d’exemple')}</Txt>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top}>
        <ScrollView ref={scroll} contentContainerStyle={st.list} keyboardShouldPersistTaps="handled">
          {s.chat.length === 0 && (
            <View style={st.hello}>
              <Txt v="h2">{tr('Salut {0} !', s.profile.prenom || '')}</Txt>
              <Txt v="body" style={{ color: colors.muted, marginTop: 6 }}>{tr('Envoie-moi une photo ou un PDF de ton programme de muscu ou de ton emploi du temps : je le lis et je cale tes séances dans tes créneaux libres.')}</Txt>
              <View style={st.bigActions}>
                <Pressable style={st.bigAction} onPress={() => setSheet('programme')}>
                  <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Mon programme de muscu')}</Txt>
                  <Txt v="caption">{tr('photo ou PDF')}</Txt>
                </Pressable>
                <Pressable style={st.bigAction} onPress={() => setSheet('emploi-du-temps')}>
                  <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Mon emploi du temps')}</Txt>
                  <Txt v="caption">{tr('cours, travail, planning')}</Txt>
                </Pressable>
              </View>
            </View>
          )}

          {s.chat.map((m) => (
            <View key={m.id} style={[st.row, m.role === 'user' && { justifyContent: 'flex-end' }]}>
              <View style={[st.bubble, m.role === 'user' ? st.mine : st.theirs]}>
                <Txt v="body" style={[{ fontSize: 15, lineHeight: 22 }, m.role === 'user' && { color: colors.white }]}>{m.text}</Txt>
                {m.card?.type === 'import' ? (
                  <ImportCard result={m.card.result} pending={pending === m.id} onApply={() => apply((m.card as { result: ImportResult }).result)} onIgnore={() => { setPending(null); say(tr('D\'accord, je n\'en tiens pas compte. Tu peux m\'envoyer une photo plus nette si besoin.')); }} />
                ) : null}
                {m.card?.type === 'week' ? <WeekCard week={week} /> : null}
              </View>
            </View>
          ))}

          {busy ? (
            <View style={st.row}>
              <View style={[st.bubble, st.theirs]}>
                <Txt v="body" style={{ fontSize: 15, color: colors.muted }}>{busy === 'read' ? tr('Je lis ton document…') : tr('Je réfléchis…')}</Txt>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {s.chat.length < 6 && !busy ? (
          <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.sugg} keyboardShouldPersistTaps="handled">
            {SUGGESTIONS.map((q) => (
              <Pressable key={q} onPress={() => { tap(); void send(q); }} style={st.suggChip} disabled={left <= 0}>
                <Txt v="caption" style={{ color: colors.ink }}>{q}</Txt>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {left <= 0 ? (
          <View style={st.limit}>
            <Txt v="small" style={{ flex: 1, color: colors.ink }}>{tr('Tu as utilisé tes {0} messages gratuits du jour. Les imports restent gratuits.', FREE_CHAT_PER_DAY)}</Txt>
            {paywallEnabled ? <Button label={tr('Premium')} onPress={() => router.push('/paywall')} style={{ minHeight: 40, paddingHorizontal: 14 }} /> : null}
          </View>
        ) : null}

        <View style={st.inputBar}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Importer un document')} onPress={() => setSheet('kind')} style={st.attach}>
            <Glyph name="plus" size={20} color={colors.accent} />
          </Pressable>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={left <= 0 ? tr('Limite du jour atteinte') : tr('Écris au coach…')}
            placeholderTextColor={colors.placeholder}
            style={st.input}
            multiline
            maxLength={1000}
            editable={left > 0}
            accessibilityLabel={tr('Message au coach')}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Envoyer')} onPress={() => void send(input)} disabled={!input.trim() || !!busy || left <= 0} style={[st.send, (!input.trim() || !!busy || left <= 0) && { opacity: 0.35 }]}>
            <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>↑</Txt>
          </Pressable>
        </View>
        {!s.premium && left > 0 && left < FREE_CHAT_PER_DAY ? <Txt v="caption" style={{ textAlign: 'center', marginBottom: 4 }}>{tr('{0} message{1} gratuit{2} restant{3} aujourd’hui', left, left > 1 ? 's' : '', left > 1 ? 's' : '', left > 1 ? 's' : '')}</Txt> : null}
      </KeyboardAvoidingView>

      <Modal transparent animationType="slide" visible={sheet !== null} onRequestClose={() => setSheet(null)}>
        <Pressable style={st.backdrop} onPress={() => setSheet(null)} accessibilityLabel={tr('Fermer')} />
        <View style={[st.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          {sheet === 'kind' ? (
            <>
              <Txt v="h2">{tr('Qu’est-ce que tu m’envoies ?')}</Txt>
              <Button kind="secondary" label={tr('Mon programme de muscu')} onPress={() => setSheet('programme')} style={{ marginTop: space.lg }} />
              <Button kind="secondary" label={tr('Mon emploi du temps')} onPress={() => setSheet('emploi-du-temps')} style={{ marginTop: space.sm }} />
            </>
          ) : sheet ? (
            <>
              <Txt v="h2">{cap(KIND_LABEL[sheet])}</Txt>
              <Txt v="small" style={{ marginTop: 4 }}>{tr('Une photo nette, bien cadrée, ou un PDF. Le fichier n’est pas conservé après la lecture.')}</Txt>
              {Platform.OS !== 'web' ? <Button kind="secondary" label={tr('Prendre une photo')} onPress={() => void pick(sheet, 'camera')} style={{ marginTop: space.lg }} /> : null}
              <Button kind="secondary" label={tr('Choisir une photo')} onPress={() => void pick(sheet, 'photo')} style={{ marginTop: space.sm }} />
              <Button kind="secondary" label={tr('Choisir un PDF')} onPress={() => void pick(sheet, 'pdf')} style={{ marginTop: space.sm }} />
            </>
          ) : null}
          <Button kind="link" label={tr('Annuler')} onPress={() => setSheet(null)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function introFor(r: ImportResult) {
  const demo = (r.kind === 'programme' ? r.program.demo : r.timetable.demo) ? tr(' (aperçu : voici un exemple de lecture)') : '';
  if (r.kind === 'programme') {
    const n = r.program.sessions.length;
    return tr('J\'ai lu « {0} » : {1} séance{2}{3}. Vérifie, puis valide.', r.program.title, n, n > 1 ? 's' : '', demo);
  }
  const days = new Set(r.timetable.blocks.map((b) => b.day)).size;
  return tr('J\'ai lu ton emploi du temps : {0} créneaux sur {1} jour{2}{3}. Vérifie, puis valide.', r.timetable.blocks.length, days, days > 1 ? 's' : '', demo);
}

function ImportCard({ result, pending, onApply, onIgnore }: { result: ImportResult; pending: boolean; onApply: () => void; onIgnore: () => void }) {
  return (
    <View style={st.card}>
      {result.kind === 'programme'
        ? result.program.sessions.map((se) => (
            <View key={se.name} style={{ marginBottom: 10 }}>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{se.name}{se.day ? ` · ${se.day}` : ''}</Txt>
              {se.exercises.map((e) => (
                <View key={e.name} style={st.cardRow}>
                  <Txt v="small" style={{ flex: 1, color: colors.ink }}>{e.name}</Txt>
                  <Txt v="small" style={{ color: colors.ink, fontFamily: fonts.medium }}>{e.sets ? `${e.sets} × ${e.reps ?? '?'}` : e.reps ?? ''}</Txt>
                </View>
              ))}
            </View>
          ))
        : WEEKDAYS.filter((d) => result.timetable.blocks.some((b) => b.day === d)).map((d) => (
            <View key={d} style={st.cardRow}>
              <Txt v="label" style={{ width: 82, fontFamily: fonts.semibold }}>{cap(d)}</Txt>
              <Txt v="small" style={{ flex: 1, color: colors.ink }}>
                {result.timetable.blocks.filter((b) => b.day === d).sort((a, b) => a.start - b.start).map((b) => `${fmtTime(b.start)}–${fmtTime(b.end)} ${b.label}`).join(' · ')}
              </Txt>
            </View>
          ))}
      {pending ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <Button label={tr('Valider')} onPress={onApply} style={{ flex: 1, minHeight: 44 }} />
          <Button kind="secondary" label={tr('Ignorer')} onPress={onIgnore} style={{ flex: 1, minHeight: 44 }} />
        </View>
      ) : null}
    </View>
  );
}

function WeekCard({ week }: { week: WeekDay[] }) {
  const today = weekdayOf();
  return (
    <View style={st.card}>
      {week.map((w) => (
        <View key={w.day} style={[st.cardRow, w.day === today && { backgroundColor: colors.brandSoft, borderRadius: 8, marginHorizontal: -6, paddingHorizontal: 6 }]}>
          <Txt v="label" style={{ width: 82, fontFamily: fonts.semibold }}>{cap(w.day)}</Txt>
          <View style={{ flex: 1 }}>
            <Txt v="small" style={{ color: colors.muted }}>
              {w.blocks.length ? tr('{0}–{1} occupé', fmtTime(w.blocks[0].start), fmtTime(w.blocks[w.blocks.length - 1].end)) : tr('Libre')}
            </Txt>
            {w.session ? <Txt v="small" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{w.session.name} · {fmtTime(w.session.at)}</Txt> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.lg, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.line },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  list: { padding: space.lg, gap: 10, flexGrow: 1 },
  hello: { backgroundColor: colors.card, borderRadius: radius.xl, padding: space.lg },
  bigActions: { gap: 10, marginTop: space.lg },
  bigAction: { backgroundColor: colors.bg, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.line, padding: 14 },
  row: { flexDirection: 'row' },
  bubble: { maxWidth: '88%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: colors.brand, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.card, borderBottomLeftRadius: 6 },
  card: { backgroundColor: colors.bg, borderRadius: 14, padding: 12, marginTop: 10 },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 5 },
  sugg: { gap: 8, paddingHorizontal: space.lg, paddingBottom: 8, alignItems: 'center' },
  suggChip: { borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' },
  limit: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: space.lg, marginBottom: 8, padding: 12, borderRadius: radius.lg, backgroundColor: colors.brandSoft },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: space.md, paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: colors.line },
  attach: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: colors.card, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,14,22,0.45)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: space.xl, paddingTop: space.xl },
});
