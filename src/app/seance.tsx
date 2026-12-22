import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight, FadeOutLeft, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph, Ring } from '@/components/brand';
import { Confetti } from '@/components/celebrate';
import { IllusBackdrop, Illustration } from '@/components/illustrations';
import { PressableScale, useCountUp } from '@/components/motion';
import { Txt } from '@/components/ui';
import { FocusPill, FocusSheet, useFocusMode } from '@/features/focus/FocusMode';
import { useToday } from '@/features/today/useToday';
import { useTraining } from '@/features/training/useTraining';
import { track } from '@/lib/analytics';
import { useStayAwake } from '@/lib/awake';
import { success, tap } from '@/lib/device';
import { HEALTH_NAME, saveWorkout } from '@/lib/integrations/health';
import { alternatives, doseFor, EQUIP, MUSCLES, type ExerciseDef, type SessionExercise } from '@/lib/exercises';
import type { Exercise } from '@/lib/organizer';
import { fmtNumber } from '@/lib/profile';
import { isTimed, targetReps, volumeOf } from '@/lib/workout';
import { fmtClock, useTimer } from '@/lib/useTimer';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, fonts, isDark, space } from '@/theme';
import { tr } from '@/i18n/tr';

type Phase = 'work' | 'rest' | 'done';
interface SetLog {
  ex: string;
  kg: number;
  reps: number;
}

/**
 * Séance guidée : une série à la fois, charge et répétitions pré-remplies avec la dernière séance,
 * repos minuté entre les séries, bilan à la fin. La quête Salle se valide depuis le bilan.
 */
export default function Seance() {
  useStayAwake('liberate-seance');
  const profile = useApp((s) => s.profile);
  const lastWeights = useApp((s) => s.lastWeights);
  const saveWeights = useApp((s) => s.saveWeights);
  const done = useApp((s) => s.done);
  const completeQuest = useApp((s) => s.completeQuest);
  const showReward = useReward((s) => s.show);
  const finishSplitDay = useApp((s) => s.finishSplitDay);
  const swapExercise = useApp((s) => s.swapExercise);
  const healthWorkouts = useApp((s) => s.integrations.healthWorkouts);
  const [healthSaved, setHealthSaved] = useState<boolean | null>(null);
  // Séance d'un jour précis du split (depuis Mon programme), sinon programme importé, sinon prochain jour du split.
  const { day } = useLocalSearchParams<{ day?: string }>();
  const dayIdx = day !== undefined && day !== '' ? Number(day) : undefined;
  const { session: imported } = useToday();
  const training = useTraining(dayIdx);
  const fromSplit = dayIdx !== undefined || !imported;
  const plan = fromSplit ? training.session : imported!;
  const [exercises, setExercises] = useState<Exercise[]>(() => plan.exercises.filter((e) => e.name));
  const [swapOpen, setSwapOpen] = useState(false);
  const [focusSheet, setFocusSheet] = useState(false);

  const [ex, setEx] = useState(0);
  const [set, setSet] = useState(1);
  const [phase, setPhase] = useState<Phase>('work');
  const [kg, setKg] = useState<Record<string, number>>(() => Object.fromEntries(exercises.map((e) => [e.name, lastWeights[e.name] ?? 20])));
  const [reps, setReps] = useState<Record<string, number>>(() => Object.fromEntries(exercises.map((e) => [e.name, targetReps(e)])));
  const [log, setLog] = useState<SetLog[]>([]);
  const [burst, setBurst] = useState(0);
  const [started] = useState(() => Date.now());
  const [endedAt, setEndedAt] = useState<number | null>(null);

  const cur = exercises[ex];
  const sets = cur?.sets ?? 3;
  const timed = cur ? isTimed(cur) : false;
  const curId = (cur as SessionExercise | undefined)?.exId;
  const alts = useMemo(() => (curId ? alternatives(curId, profile.salle.materiel) : []), [curId, profile.salle.materiel]);
  const focus = useFocusMode(phase !== 'done');

  // Remplacer l'exercice en cours (machine prise, pas de matériel…) ; retenu pour ce jour du split.
  const swap = (d: ExerciseDef) => {
    if (!cur) return;
    const next: SessionExercise = { ...doseFor(d, profile.salle.niveau), name: d.name, exId: d.id, muscle: d.muscle, cue: d.cue };
    setExercises((list) => list.map((e, i) => (i === ex ? next : e)));
    setKg((m) => ({ ...m, [d.name]: m[d.name] ?? lastWeights[d.name] ?? 20 }));
    setReps((m) => ({ ...m, [d.name]: m[d.name] ?? targetReps(next) }));
    setSet(1);
    if (fromSplit) swapExercise(`${training.split.id}:${training.session.dayIndex}:${ex}`, d.id);
    setSwapOpen(false);
    tap();
  };
  const rest = useTimer(cur?.restSec ?? 90, () => {
    success();
    setPhase('work');
  });

  const totalSets = exercises.reduce((a, e) => a + (e.sets ?? 3), 0);
  const progress = log.length / Math.max(1, totalSets);

  const finishSet = () => {
    if (!cur) return;
    success();
    setLog((l) => [...l, { ex: cur.name, kg: timed ? 0 : kg[cur.name], reps: reps[cur.name] }]);
    if (!timed) saveWeights({ [cur.name]: kg[cur.name] });
    const lastSet = set >= sets;
    const lastEx = ex >= exercises.length - 1;
    if (lastSet && lastEx) {
      track('workout_completed', { sets: log.length + 1 });
      if (fromSplit) finishSplitDay(training.session.dayIndex, training.split.days.length);
      const end = Date.now();
      setEndedAt(end);
      // Santé / Health Connect relié : la séance y est enregistrée (renforcement musculaire).
      if (healthWorkouts) void saveWorkout(new Date(started), new Date(end), plan.name || 'Séance Liberate').then(setHealthSaved);
      setPhase('done');
      setBurst(1);
      return;
    }
    if (lastSet) {
      setEx(ex + 1);
      setSet(1);
    } else setSet(set + 1);
    setPhase('rest');
    rest.startWith(cur.restSec ?? 90);
  };

  const quit = () => router.back();

  if (phase === 'done') return <Summary healthSaved={healthSaved} log={log} minutes={Math.max(1, Math.round(((endedAt ?? started) - started) / 60000))} burst={burst} gymDone={done.includes('gym')} onValidate={() => {
    const r = completeQuest('gym');
    if (r) showReward(r);
    router.back();
  }} />;

  if (!cur) return null;
  const next = set >= sets ? exercises[ex + 1] : cur;

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      {/* Mode focus : barre d'état masquée, « Ne pas déranger » si possible. */}
      <StatusBar hidden />
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Quitter la séance')} onPress={quit} style={st.round}>
          <Glyph name="close" size={20} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt v="caption">{plan.name}</Txt>
          <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Exercice {0} sur {1}', ex + 1, exercises.length)}</Txt>
        </View>
        <View style={st.round}>
          <Txt v="caption" style={{ fontFamily: fonts.semibold, color: colors.ink }}>{Math.round(progress * 100)}%</Txt>
        </View>
      </View>
      <View style={st.segments}>
        {exercises.map((e, i) => (
          <View key={e.name + i} style={[st.segment, { backgroundColor: i < ex ? colors.brand : i === ex ? colors.brandLight : colors.line }]} />
        ))}
      </View>
      <View style={st.focusRow}>
        <FocusPill status={focus.status} onPress={() => setFocusSheet(true)} />
      </View>
      <FocusSheet visible={focusSheet} onClose={() => setFocusSheet(false)} onRetry={focus.retry} />
      <SwapSheet visible={swapOpen} current={cur} options={alts} onPick={swap} onClose={() => setSwapOpen(false)} />

      {phase === 'rest' ? (
        <Animated.View key="rest" entering={FadeIn.duration(250)} style={st.restWrap}>
          <Txt v="label" style={st.kicker}>REPOS</Txt>
          <Ring value={rest.progress} size={240} stroke={16}>
            <Txt v="display" style={{ fontSize: 56, lineHeight: 64 }}>{fmtClock(rest.left)}</Txt>
          </Ring>
          <View style={st.restBtns}>
            <Pressable accessibilityRole="button" onPress={() => { tap(); rest.add(15); }} style={st.pill}>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('+15 s')}</Txt>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { tap(); rest.reset(0); setPhase('work'); }} style={[st.pill, { backgroundColor: colors.dark }]}>
              <Glyph name="skip" size={18} color={colors.white} />
              <Txt v="label" style={{ fontFamily: fonts.semibold, color: colors.white }}>{tr('Passer')}</Txt>
            </Pressable>
          </View>
          {next ? (
            <View style={st.nextCard}>
              <Txt v="caption">{tr('Ensuite')}</Txt>
              <Txt v="h3">{next.name}</Txt>
              <Txt v="small">{tr('Série {0} sur {1} · {2}{3}', next === cur ? set : 1, next.sets ?? 3, next.reps ?? '10', isTimed(next) ? '' : tr(' répétitions'))}</Txt>
            </View>
          ) : null}
        </Animated.View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 140 }}>
          <Animated.View key={`${ex}-${set}`} entering={FadeInRight.duration(300).reduceMotion(ReduceMotion.System)} exiting={FadeOutLeft.duration(200)} style={st.work}>
            <View style={st.exTop}>
              <View style={st.exIcon}><Glyph name="dumbbell" size={26} color={colors.white} /></View>
              {alts.length && set === 1 ? (
                <Pressable accessibilityRole="button" accessibilityLabel={tr('Remplacer {0}', cur.name)} onPress={() => setSwapOpen(true)} style={st.swapBtn}>
                  <Glyph name="reset" size={16} color={colors.accent} />
                  <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{tr('Remplacer')}</Txt>
                </Pressable>
              ) : null}
            </View>
            <Txt v="title" style={{ marginTop: space.md }}>{cur.name}</Txt>
            <Txt v="body" style={{ color: colors.muted }}>{tr('{0}Objectif : {1}{2}', (cur as SessionExercise).muscle ? `${MUSCLES[(cur as SessionExercise).muscle]} · ` : '', cur.reps ?? '10', timed ? '' : tr(' répétitions'))}</Txt>
            {(cur as SessionExercise).cue ? (
              <View style={st.cue}>
                <Glyph name="spark" size={14} color={colors.accent} />
                <Txt v="small" style={{ flex: 1, color: colors.ink }}>{(cur as SessionExercise).cue}</Txt>
              </View>
            ) : null}
            <View style={st.setDots}>
              {Array.from({ length: sets }, (_, i) => (
                <View key={i} style={[st.setDot, i < set - 1 && { backgroundColor: colors.brand }, i === set - 1 && { borderColor: colors.brand, borderWidth: 3 }]} />
              ))}
              <Txt v="label" style={{ fontFamily: fonts.semibold, marginLeft: 6 }}>{tr('Série {0} sur {1}', set, sets)}</Txt>
            </View>

            {!timed ? (
              <BigStepper label={tr('Charge')} unit="kg" value={kg[cur.name]} step={2.5} min={0} onChange={(v) => setKg({ ...kg, [cur.name]: v })} hint={lastWeights[cur.name] !== undefined ? tr('Dernière fois : {0} kg', fmtNumber(lastWeights[cur.name])) : tr('Choisis une charge que tu tiens proprement')} />
            ) : null}
            <BigStepper label={timed ? tr('Durée tenue') : tr('Répétitions')} unit={timed ? 's' : ''} value={reps[cur.name]} step={timed ? 5 : 1} min={1} onChange={(v) => setReps({ ...reps, [cur.name]: v })} />
          </Animated.View>

          <Txt v="h3" style={{ marginTop: space.xl, marginBottom: space.sm }}>{tr('Au programme')}</Txt>
          {exercises.map((e, i) => (
            <View key={e.name + i} style={[st.listRow, i === ex && { borderColor: colors.brand }]}>
              <View style={[st.listDot, i < ex && { backgroundColor: colors.brand }]}>{i < ex ? <Glyph name="check" size={14} color={colors.white} /> : null}</View>
              <Txt v="body" style={[{ flex: 1, fontSize: 15 }, i < ex && { color: colors.muted }]}>{e.name}</Txt>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('{0} × {1}', e.sets ?? 3, e.reps ?? '10')}</Txt>
            </View>
          ))}
        </ScrollView>
      )}

      {phase === 'work' ? (
        <View style={st.foot}>
          <PressableScale accessibilityRole="button" onPress={finishSet} style={st.cta}>
            <Glyph name="check" size={22} color={colors.white} strokeWidth={2.6} />
            <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 16 }}>{tr('Série terminée')}</Txt>
          </PressableScale>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** Exercices de remplacement : même muscle, matériel disponible. */
function SwapSheet({ visible, current, options, onPick, onClose }: { visible: boolean; current?: Exercise; options: ExerciseDef[]; onPick: (d: ExerciseDef) => void; onClose: () => void }) {
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr('Fermer')} />
      <View style={st.sheet}>
        <View style={st.handle} />
        <Txt v="h2">{tr('Remplacer')}</Txt>
        <Txt v="small" style={{ marginTop: 2 }}>{current ? tr('{0} : machine prise ou pas le matériel ? Choisis une alternative.', current.name) : ''}</Txt>
        <ScrollView style={{ maxHeight: 420, marginTop: space.md }}>
          {options.map((o) => (
            <Pressable key={o.id} accessibilityRole="button" onPress={() => onPick(o)} style={st.altRow}>
              <View style={{ flex: 1 }}>
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>{o.name}</Txt>
                <Txt v="small">{EQUIP[o.equip]} · {o.cue}</Txt>
              </View>
              <Glyph name="next" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

function BigStepper({ label, unit, value, step, min, onChange, hint }: { label: string; unit: string; value: number; step: number; min: number; onChange: (v: number) => void; hint?: string }) {
  const change = (d: number) => {
    tap();
    onChange(Math.max(min, Math.round((value + d) * 10) / 10));
  };
  return (
    <View style={st.stepper}>
      <Txt v="caption" style={{ fontFamily: fonts.semibold }}>{label}</Txt>
      <View style={st.stepRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Moins {0}', step)} onPress={() => change(-step)} style={st.stepBtn}>
          <Glyph name="minus" size={22} />
        </Pressable>
        <Txt v="display" style={{ fontSize: 40, lineHeight: 48, minWidth: 120, textAlign: 'center' }} accessibilityLabel={`${label} ${value} ${unit}`}>
          {fmtNumber(value)}
          {unit ? <Txt v="h3" style={{ color: colors.muted }}> {unit}</Txt> : null}
        </Txt>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Plus {0}', step)} onPress={() => change(step)} style={[st.stepBtn, { backgroundColor: colors.dark }]}>
          <Glyph name="plus" size={22} color={colors.white} />
        </Pressable>
      </View>
      {hint ? <Txt v="small" style={{ textAlign: 'center' }}>{hint}</Txt> : null}
    </View>
  );
}

function Summary({ log, minutes, burst, gymDone, onValidate, healthSaved }: { log: SetLog[]; minutes: number; burst: number; gymDone: boolean; onValidate: () => void; healthSaved: boolean | null }) {
  const volume = volumeOf(log);
  const shownVolume = useCountUp(volume, 1100);
  const exercises = [...new Set(log.map((s) => s.ex))];
  return (
    <SafeAreaView style={[st.safe, { backgroundColor: isDark ? colors.bg : colors.dark }]} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: 140, alignItems: 'center' }}>
        <Animated.View entering={FadeInDown.duration(500).reduceMotion(ReduceMotion.System)}>
          <IllusBackdrop id="muscle" style={st.trophy}>
            <Illustration id="muscle" height={128} />
          </IllusBackdrop>
        </Animated.View>
        <Txt v="display" style={{ color: colors.white, textAlign: 'center', marginTop: space.lg }}>{tr('Séance terminée')}</Txt>
        <Txt v="body" style={{ color: 'rgba(255,255,255,0.75)', textAlign: 'center', marginTop: 4 }}>{tr('Bien joué. Tes charges sont gardées pour la prochaine fois.')}</Txt>
        <View style={st.sumStats}>
          {[
            [`${minutes} min`, 'Durée'],
            [String(log.length), 'Séries'],
            [`${fmtNumber(Math.round(shownVolume))} kg`, 'Volume'],
          ].map(([v, k], i) => (
            <Animated.View key={k} entering={FadeInDown.delay(200 + i * 90).duration(450).reduceMotion(ReduceMotion.System)} style={st.sumStat}>
              <Txt v="h2" style={{ color: colors.white }}>{v}</Txt>
              <Txt v="caption" style={{ color: 'rgba(255,255,255,0.65)' }}>{k}</Txt>
            </Animated.View>
          ))}
        </View>
        {healthSaved !== null ? (
          <Animated.View entering={FadeInDown.delay(500).duration(400).reduceMotion(ReduceMotion.System)} style={st.healthPill}>
            <Glyph name={healthSaved ? 'activity' : 'close'} size={16} color={colors.white} />
            <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>
              {healthSaved ? tr('Enregistrée dans {0}', HEALTH_NAME) : tr('Pas enregistrée dans {0}', HEALTH_NAME)}
            </Txt>
          </Animated.View>
        ) : null}
        <View style={{ alignSelf: 'stretch', marginTop: space.lg }}>
          {exercises.map((name) => {
            const s = log.filter((x) => x.ex === name);
            const best = Math.max(...s.map((x) => x.kg));
            return (
              <View key={name} style={st.sumRow}>
                <Txt v="label" style={{ color: colors.white, flex: 1 }}>{name}</Txt>
                <Txt v="label" style={{ color: 'rgba(255,255,255,0.7)' }}>{tr('{0} × {1}', s.length, best ? `${fmtNumber(best)} kg` : `${s[0].reps}`)}</Txt>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <View style={st.foot}>
        <PressableScale accessibilityRole="button" onPress={onValidate} style={[st.cta, { backgroundColor: colors.brand }]}>
          <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 16 }}>{gymDone ? tr('Terminer') : tr('Valider ma quête Salle')}</Txt>
        </PressableScale>
      </View>
      <Confetti burst={burst} palette={['#FFFFFF', '#F2B544', colors.brandLight, colors.brand]} originY={0.2} />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  healthPill: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.md, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.14)' },
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.sm, gap: 12 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  segments: { flexDirection: 'row', gap: 6, paddingHorizontal: space.lg, marginTop: space.md },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  work: { backgroundColor: colors.surface, borderRadius: 28, padding: space.xl },
  exTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  swapBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 40, borderRadius: 999, backgroundColor: colors.brandSoft },
  cue: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: space.md, backgroundColor: colors.brandSoft, borderRadius: 14, padding: 12 },
  focusRow: { alignItems: 'center', marginTop: space.md },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,14,22,0.35)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: space.xl, paddingTop: 10, paddingBottom: 40 },
  handle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.handle, marginBottom: space.lg },
  altRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  exIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  setDots: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.md },
  setDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.line },
  stepper: { marginTop: space.xl, alignItems: 'center', gap: 6, backgroundColor: colors.bg, borderRadius: 22, paddingVertical: space.lg },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 18, padding: 14, marginBottom: 8, borderWidth: 2, borderColor: 'transparent' },
  listDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  restWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  kicker: { letterSpacing: 2, fontFamily: fonts.semibold, color: colors.accent, marginBottom: space.lg },
  restBtns: { flexDirection: 'row', gap: 12, marginTop: space.xl },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 20, minHeight: 48 },
  nextCard: { alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: 22, padding: space.lg, marginTop: space.xl },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, paddingBottom: space.xl },
  cta: { flexDirection: 'row', gap: 8, backgroundColor: colors.dark, borderRadius: 999, minHeight: 58, alignItems: 'center', justifyContent: 'center' },
  trophy: { width: 180, height: 180, borderRadius: 90, alignItems: 'center', justifyContent: 'flex-end', marginTop: space.xl },
  sumStats: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: space.xl },
  sumStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 14, alignItems: 'center' },
  sumRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.15)' },
});
