import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph, Ring } from '@/components/brand';
import { CoachLogo } from '@/components/coach';
import { Confetti } from '@/components/celebrate';
import { Glass } from '@/components/glass';
import { IllusBackdrop } from '@/components/illustrations';
import { PressableScale } from '@/components/motion';
import { QuestArt, useQuestArt } from '@/components/quest-art';
import { Scene } from '@/components/scene';
import { SwipeToConfirm } from '@/components/swipe';
import { Txt } from '@/components/ui';
import { sceneForQuest } from '@/features/today/sceneFor';
import { FocusPill, FocusSheet, useFocusMode } from '@/features/focus/FocusMode';
import { DUO_QUESTS, duoQuestId } from '@/lib/duo';
import { useToday } from '@/features/today/useToday';
import { useStayAwake } from '@/lib/awake';
import { success, tap } from '@/lib/device';
import { MOOD_FACES } from '@/lib/questArt';
import { MOODS } from '@/lib/trackers';
import { fmtClock, useTimer } from '@/lib/useTimer';
import type { Quest } from '@/lib/types';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, domainHero, domains, fonts, isDark, space } from '@/theme';
import { tr } from '@/i18n/tr';

/** Durée de concentration proposée par défaut, selon la quête (en minutes). */
const FOCUS: Record<string, number> = { gym: 45, learn: 25, mood: 5, sleep: 15, screen: 30, family: 15, friend: 15, couple: 30, outing: 45, meal: 15 };
const PRESETS = [5, 15, 25, 45];

const TIPS: Record<string, string> = {
  gym: tr('Échauffe-toi 5 minutes et note tes charges : la progression se voit sur plusieurs semaines, pas en une séance.'),
  meal: tr('Commence par les légumes et les protéines, mange lentement : ton corps met environ 20 minutes à sentir qu\'il est rassasié.'),
  sleep: tr('Écran coupé 30 minutes avant, chambre fraîche et sombre. Même heure de coucher le week-end, autant que possible.'),
  learn: tr('Une seule chose à la fois, téléphone dans une autre pièce. À la fin, résume en 3 phrases ce que tu as appris.'),
  mood: "Note une chose qui t'a pesé et une chose qui t'a fait du bien aujourd'hui. Pas besoin d'en écrire plus.",
  family: tr('Un appel de 10 minutes compte plus qu\'un long message. Pose une question précise sur leur semaine.'),
  friend: tr('Propose une date et un lieu tout de suite : « on se voit jeudi ? » marche mieux que « faudrait qu\'on se voie ».'),
  couple: tr('Un moment sans téléphone, même court. Demande ce qui a été le meilleur moment de sa journée.'),
  outing: tr('Sors sans but précis : marche, parc, expo gratuite. Le plus dur, c\'est de passer la porte.'),
  screen: 'Mets le téléphone en mode avion ou dans un tiroir. Prévois quoi faire à la place avant de commencer.',
  irl: tr('Arrive un peu en avance, présente-toi à quelqu\'un. Tu valides sur place, à partir de 30 minutes avant le début.'),
};

export default function QuestDetail() {
  useStayAwake('liberate-quest');
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { quests, session } = useToday();
  const done = useApp((s) => s.done);
  const streak = useApp((s) => s.streak);
  const showStreaks = useApp((s) => s.settings.showStreaks);
  const completeQuest = useApp((s) => s.completeQuest);
  const showReward = useReward((s) => s.show);
  const q = quests.find((x) => x.id === id);
  const duo = useApp((s) => s.duos.find((d) => id === duoQuestId(d.id)));
  const ill = useQuestArt(duo ? `duo-${duo.quest}` : (id ?? ''));
  const mood = useApp((s) => s.tracks.humeur?.[s.day] ?? 0);
  const setTrack = useApp((s) => s.setTrack);
  const base = id?.startsWith('irl-') ? 'irl' : duo ? `duo-${duo.quest}` : (id ?? '');
  const [burst, setBurst] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const timer = useTimer((duo ? DUO_QUESTS[duo.quest].minutes : (FOCUS[base] ?? 15)) * 60, () => {
    success();
    setFinished(true);
  });
  // « Ne pas déranger » tant que le minuteur tourne.
  const focus = useFocusMode(timer.running);
  const [focusSheet, setFocusSheet] = useState(false);

  if (!q) {
    return (
      <SafeAreaView style={[st.safe, { padding: space.xl }]}>
        <Txt v="h2">{tr('Cette quête n’est plus disponible')}</Txt>
        <Txt v="body" style={{ color: colors.muted, marginTop: 6 }}>{tr('Elle a peut-être changé avec la nouvelle journée.')}</Txt>
        <PressableScale onPress={() => router.back()} style={[st.cta, { marginTop: space.xl }]}>
          <Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold }}>{tr('Retour')}</Txt>
        </PressableScale>
      </SafeAreaView>
    );
  }

  const d = domains[q.domain];
  const isDone = done.includes(q.id);

  const confirm = () => {
    const r = completeQuest(q.id);
    if (!r) {
      setNotice(useApp.getState().coach);
      return;
    }
    setBurst((b) => b + 1);
    success();
    showReward(r);
    setTimeout(() => router.back(), 900);
  };

  return (
    <View style={st.safe}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <Hero illustrated={!!ill} q={q}>
          <View style={[st.topBar, { paddingTop: insets.top + 8 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => router.back()}>
              <Glass radius={24} interactive style={st.round}>
                <Glyph name="back" size={22} color={colors.ink} />
              </Glass>
            </Pressable>
            <Glass tone="dark" clear={!ill} style={st.xp}>
              <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>+{q.xp} XP</Txt>
            </Glass>
          </View>
          {ill ? (
            <View style={st.heroIllus}>
              {q.id === 'mood' ? (
                <View style={st.faces}>
                  {MOOD_FACES.map((f) => {
                    const label = MOODS.find((m) => m.value === f.value)!.label;
                    const on = mood === f.value;
                    return (
                      <PressableScale
                        key={f.id}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        accessibilityState={{ selected: on }}
                        onPress={() => (tap(), setTrack('humeur', f.value))}
                        style={[st.face, on && st.faceOn]}
                      >
                        <QuestArt id={f.id} height={72} />
                        <Txt v="label" style={{ fontFamily: fonts.semibold }}>{label}</Txt>
                      </PressableScale>
                    );
                  })}
                </View>
              ) : (
                <QuestArt id={ill} height={200} />
              )}
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <Animated.View entering={FadeInDown.delay(80).duration(450).reduceMotion(ReduceMotion.System)} style={{ paddingHorizontal: space.xl, paddingBottom: 52 }}>
            <Glass clear style={st.tag}>
              <View style={[st.dot, { backgroundColor: d.color }]} />
              <Txt v="caption" style={{ color: colors.ink, fontFamily: fonts.semibold }}>{d.label}</Txt>
            </Glass>
            <Txt v="display" style={{ color: ill ? colors.ink : colors.white, marginTop: 10 }}>{q.title}</Txt>
            <Txt v="body" style={{ color: ill ? colors.muted : 'rgba(255,255,255,0.88)', marginTop: 4 }}>{q.detail}</Txt>
          </Animated.View>
        </Hero>

        <View style={st.sheet}>
          <View style={st.handle} />
          <View style={st.stats}>
            {[
              [tr('Gain'), `+${q.xp} XP`],
              [tr('Domaine'), d.label],
              ...(showStreaks ? [[tr('Série'), tr('{0} j', streak)]] : []),
            ].map(([k, v]) => (
              <View key={k} style={st.stat}>
                <Txt v="caption">{k}</Txt>
                <Txt v="h3">{v}</Txt>
              </View>
            ))}
          </View>

          {/* L'humeur se note en touchant un visage : pas de minuteur. */}
          {base === 'mood' ? null : (
          <Animated.View entering={FadeInDown.delay(150).duration(450).reduceMotion(ReduceMotion.System)} style={st.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Txt v="h3">{tr('Mode focus')}</Txt>
              <FocusPill status={focus.status} onPress={() => setFocusSheet(true)} />
            </View>
            <Txt v="small" style={{ marginTop: 2 }}>{tr('Lance le minuteur : ton téléphone passe en « Ne pas déranger » jusqu’à la fin. Tu peux valider quand tu veux.')}</Txt>
            <FocusSheet visible={focusSheet} onClose={() => setFocusSheet(false)} onRetry={focus.retry} />
            <View style={{ alignItems: 'center', marginVertical: space.lg }}>
              <Ring value={timer.progress} size={210} stroke={14}>
                <Txt v="display" style={{ fontSize: 44, lineHeight: 52 }} accessibilityLabel={tr('Temps restant {0}', fmtClock(timer.left))}>{fmtClock(timer.left)}</Txt>
                <Txt v="small">{finished ? tr('Terminé, bravo') : timer.running ? tr('En cours') : tr('Prêt')}</Txt>
              </Ring>
            </View>
            <View style={st.presets}>
              {PRESETS.map((m) => {
                const on = !timer.running && Math.round(timer.total / 60000) === m;
                return (
                  <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); setFinished(false); timer.reset(m * 60); }} style={[st.preset, on && st.presetOn]}>
                    <Txt v="label" style={[{ fontFamily: fonts.semibold }, on && { color: colors.onBrand }]}>{m} min</Txt>
                  </Pressable>
                );
              })}
            </View>
            <View style={st.controls}>
              <Pressable accessibilityRole="button" accessibilityLabel={tr('Recommencer')} onPress={() => { tap(); setFinished(false); timer.reset(); }} style={st.ctrlSmall}>
                <Glyph name="reset" size={20} />
              </Pressable>
              <PressableScale accessibilityRole="button" accessibilityLabel={timer.running ? tr('Pause') : tr('Démarrer')} onPress={() => { setFinished(false); if (timer.running) timer.pause(); else timer.start(); }} style={st.ctrlBig}>
                <Glyph name={timer.running ? 'pause' : 'play'} size={28} color={colors.onBrand} filled />
              </PressableScale>
              <Pressable accessibilityRole="button" accessibilityLabel={tr('Ajouter 5 minutes')} onPress={() => { tap(); timer.add(300); }} style={st.ctrlSmall}>
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>+5</Txt>
              </Pressable>
            </View>
          </Animated.View>
          )}

          {base === 'gym' ? (
            <Animated.View entering={FadeInDown.delay(220).duration(450).reduceMotion(ReduceMotion.System)}>
              <PressableScale accessibilityRole="button" onPress={() => router.replace('/seance')} style={st.seance}>
                <View style={st.seanceIcon}><Glyph name="dumbbell" size={22} color={colors.onBrand} /></View>
                <View style={{ flex: 1 }}>
                  <Txt v="h3" style={{ color: colors.onBrand }}>{tr('Séance guidée')}</Txt>
                  <Txt v="small" style={{ color: colors.onBrand }}>{tr('{0} · séries, charges et repos', session ? session.name : tr('Full body'))}</Txt>
                </View>
                <Glyph name="next" size={22} color={colors.onBrand} />
              </PressableScale>
            </Animated.View>
          ) : null}

          <Animated.View entering={FadeInDown.delay(280).duration(450).reduceMotion(ReduceMotion.System)} style={st.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <CoachLogo size={28} />
              <Txt v="h3">{tr('Le conseil du coach')}</Txt>
            </View>
            <Txt v="body" style={{ marginTop: 8, fontSize: 15, lineHeight: 23 }}>{(duo ? DUO_QUESTS[duo.quest].tip : TIPS[base]) ?? tr('Fais-la simplement, même en version courte : la régularité compte plus que la perfection.')}</Txt>
          </Animated.View>
        </View>
      </ScrollView>

      <Animated.View entering={FadeIn.delay(300)} style={st.bottom}>
        <Glass radius={0} style={[st.bottomGlass, { paddingBottom: insets.bottom + 12 }]}>
          {notice ? <Txt v="small" style={st.notice}>{notice}</Txt> : null}
          <SwipeToConfirm label={tr('Glisse quand c\'est fait')} doneLabel={tr('Quête validée')} done={isDone} onConfirm={confirm} tint={colors.dark} />
        </Glass>
      </Animated.View>
      <Confetti burst={burst} palette={[d.color, colors.brand, colors.brandLight, '#FFA89B', '#FFFFFF']} originY={0.7} />
    </View>
  );
}

/** En-tête : dessin de la quête sur le pastel de son domaine pour les quêtes illustrées, illustration vectorielle sinon. */
function Hero({ illustrated, q, children }: { illustrated: boolean; q: Quest; children: React.ReactNode }) {
  if (illustrated) return <IllusBackdrop tint={[domainHero[q.domain], colors.bg]} style={{ minHeight: 470 }}>{children}</IllusBackdrop>;
  return (
    <Scene kind={sceneForQuest(q)} shade style={{ height: 360 }}>
      {children}
    </Scene>
  );
}

const st = StyleSheet.create({
  heroIllus: { alignItems: 'center', justifyContent: 'flex-end', paddingTop: 8, paddingBottom: 4 },
  faces: { flexDirection: 'row', alignSelf: 'stretch', gap: 8, paddingHorizontal: space.lg, paddingVertical: 24 },
  face: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: 24, borderWidth: 2, borderColor: 'transparent', backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.55)' },
  faceOn: { backgroundColor: colors.surface, borderColor: colors.accent },
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.lg },
  round: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  xp: { paddingHorizontal: 14, paddingVertical: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  sheet: { marginTop: -32, backgroundColor: colors.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: space.lg, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.handle, marginBottom: space.lg },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 20, padding: 14 },
  card: { backgroundColor: colors.surface, borderRadius: 24, padding: space.xl, marginTop: space.md },
  presets: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  preset: { paddingHorizontal: 14, minHeight: 40, borderRadius: 999, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  presetOn: { backgroundColor: colors.dark },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginTop: space.lg },
  ctrlSmall: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  ctrlBig: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  seance: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.dark, borderRadius: 24, padding: space.lg, marginTop: space.md },
  seanceIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bottomGlass: { paddingHorizontal: space.lg, paddingTop: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  notice: { color: colors.ink, textAlign: 'center', marginBottom: 8 },
  cta: { backgroundColor: colors.dark, borderRadius: 999, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
});
