import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight, FadeOutLeft, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph, Ring } from '@/components/brand';
import { Confetti } from '@/components/celebrate';
import { IllusBackdrop, Illustration } from '@/components/illustrations';
import { PressableScale, useCountUp } from '@/components/motion';
import { Txt } from '@/components/ui';
import { defaultSession, useToday } from '@/features/today/useToday';
import { track } from '@/lib/analytics';
import { useStayAwake } from '@/lib/awake';
import { success, tap } from '@/lib/device';
import { fmtNumber } from '@/lib/profile';
import { isTimed, targetReps, volumeOf } from '@/lib/workout';
import { fmtClock, useTimer } from '@/lib/useTimer';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, fonts, space } from '@/theme';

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
  const { session } = useToday();
  const plan = useMemo(() => session ?? defaultSession(profile), [session, profile]);
  const exercises = plan.exercises.filter((e) => e.name);

  const [ex, setEx] = useState(0);
  const [set, setSet] = useState(1);
  const [phase, setPhase] = useState<Phase>('work');
  const [kg, setKg] = useState<Record<string, number>>(() => Object.fromEntries(exercises.map((e) => [e.name, lastWeights[e.name] ?? 20])));
  const [reps, setReps] = useState<Record<string, number>>(() => Object.fromEntries(exercises.map((e) => [e.name, targetReps(e)])));
  const [log, setLog] = useState<SetLog[]>([]);
  const [burst, setBurst] = useState(0);
  const started = useRef(Date.now());
  const [endedAt, setEndedAt] = useState<number | null>(null);

  const cur = exercises[ex];
  const sets = cur?.sets ?? 3;
  const timed = cur ? isTimed(cur) : false;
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
      setEndedAt(Date.now());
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

  if (phase === 'done') return <Summary log={log} minutes={Math.max(1, Math.round(((endedAt ?? Date.now()) - started.current) / 60000))} burst={burst} gymDone={done.includes('gym')} onValidate={() => {
    const r = completeQuest('gym');
    if (r) showReward(r);
    router.back();
  }} />;

  if (!cur) return null;
  const next = set >= sets ? exercises[ex + 1] : cur;

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quitter la séance" onPress={quit} style={st.round}>
          <Glyph name="close" size={20} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt v="caption">{plan.name}</Txt>
          <Txt v="label" style={{ fontFamily: fonts.semibold }}>Exercice {ex + 1} sur {exercises.length}</Txt>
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

      {phase === 'rest' ? (
        <Animated.View key="rest" entering={FadeIn.duration(250)} style={st.restWrap}>
          <Txt v="label" style={st.kicker}>REPOS</Txt>
          <Ring value={rest.progress} size={240} stroke={16}>
            <Txt v="display" style={{ fontSize: 56, lineHeight: 64 }}>{fmtClock(rest.left)}</Txt>
          </Ring>
          <View style={st.restBtns}>
            <Pressable accessibilityRole="button" onPress={() => { tap(); rest.add(15); }} style={st.pill}>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>+15 s</Txt>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { tap(); rest.reset(0); setPhase('work'); }} style={[st.pill, { backgroundColor: colors.dark }]}>
              <Glyph name="skip" size={18} color={colors.white} />
              <Txt v="label" style={{ fontFamily: fonts.semibold, color: colors.white }}>Passer</Txt>
            </Pressable>
          </View>
          {next ? (
            <View style={st.nextCard}>
              <Txt v="caption">Ensuite</Txt>
              <Txt v="h3">{next.name}</Txt>
              <Txt v="small">Série {next === cur ? set : 1} sur {next.sets ?? 3} · {next.reps ?? '10'}{isTimed(next) ? '' : ' répétitions'}</Txt>
            </View>
          ) : null}
        </Animated.View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 140 }}>
          <Animated.View key={`${ex}-${set}`} entering={FadeInRight.duration(300).reduceMotion(ReduceMotion.System)} exiting={FadeOutLeft.duration(200)} style={st.work}>
            <View style={st.exIcon}><Glyph name="dumbbell" size={26} color={colors.white} /></View>
            <Txt v="title" style={{ marginTop: space.md }}>{cur.name}</Txt>
            <Txt v="body" style={{ color: colors.muted }}>Objectif : {cur.reps ?? '10'}{timed ? '' : ' répétitions'}</Txt>
            <View style={st.setDots}>
              {Array.from({ length: sets }, (_, i) => (
                <View key={i} style={[st.setDot, i < set - 1 && { backgroundColor: colors.brand }, i === set - 1 && { borderColor: colors.brand, borderWidth: 3 }]} />
              ))}
              <Txt v="label" style={{ fontFamily: fonts.semibold, marginLeft: 6 }}>Série {set} sur {sets}</Txt>
            </View>

            {!timed ? (
              <BigStepper label="Charge" unit="kg" value={kg[cur.name]} step={2.5} min={0} onChange={(v) => setKg({ ...kg, [cur.name]: v })} hint={lastWeights[cur.name] !== undefined ? `Dernière fois : ${fmtNumber(lastWeights[cur.name])} kg` : 'Choisis une charge que tu tiens proprement'} />
            ) : null}
            <BigStepper label={timed ? 'Durée tenue' : 'Répétitions'} unit={timed ? 's' : ''} value={reps[cur.name]} step={timed ? 5 : 1} min={1} onChange={(v) => setReps({ ...reps, [cur.name]: v })} />
          </Animated.View>

          <Txt v="h3" style={{ marginTop: space.xl, marginBottom: space.sm }}>Au programme</Txt>
          {exercises.map((e, i) => (
            <View key={e.name + i} style={[st.listRow, i === ex && { borderColor: colors.brand }]}>
              <View style={[st.listDot, i < ex && { backgroundColor: colors.brand }]}>{i < ex ? <Glyph name="check" size={14} color={colors.white} /> : null}</View>
              <Txt v="body" style={[{ flex: 1, fontSize: 15 }, i < ex && { color: colors.muted }]}>{e.name}</Txt>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{e.sets ?? 3} × {e.reps ?? '10'}</Txt>
            </View>
          ))}
        </ScrollView>
      )}

      {phase === 'work' ? (
        <View style={st.foot}>
          <PressableScale accessibilityRole="button" onPress={finishSet} style={st.cta}>
            <Glyph name="check" size={22} color={colors.white} strokeWidth={2.6} />
            <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 16 }}>Série terminée</Txt>
          </PressableScale>
        </View>
      ) : null}
    </SafeAreaView>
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
        <Pressable accessibilityRole="button" accessibilityLabel={`Moins ${step}`} onPress={() => change(-step)} style={st.stepBtn}>
          <Glyph name="minus" size={22} />
        </Pressable>
        <Txt v="display" style={{ fontSize: 40, lineHeight: 48, minWidth: 120, textAlign: 'center' }} accessibilityLabel={`${label} ${value} ${unit}`}>
          {fmtNumber(value)}
          {unit ? <Txt v="h3" style={{ color: colors.muted }}> {unit}</Txt> : null}
        </Txt>
        <Pressable accessibilityRole="button" accessibilityLabel={`Plus ${step}`} onPress={() => change(step)} style={[st.stepBtn, { backgroundColor: colors.dark }]}>
          <Glyph name="plus" size={22} color={colors.white} />
        </Pressable>
      </View>
      {hint ? <Txt v="small" style={{ textAlign: 'center' }}>{hint}</Txt> : null}
    </View>
  );
}

function Summary({ log, minutes, burst, gymDone, onValidate }: { log: SetLog[]; minutes: number; burst: number; gymDone: boolean; onValidate: () => void }) {
  const volume = volumeOf(log);
  const shownVolume = useCountUp(volume, 1100);
  const exercises = [...new Set(log.map((s) => s.ex))];
  return (
    <SafeAreaView style={[st.safe, { backgroundColor: colors.dark }]} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: 140, alignItems: 'center' }}>
        <Animated.View entering={FadeInDown.duration(500).reduceMotion(ReduceMotion.System)}>
          <IllusBackdrop id="muscle" style={st.trophy}>
            <Illustration id="muscle" height={128} />
          </IllusBackdrop>
        </Animated.View>
        <Txt v="display" style={{ color: colors.white, textAlign: 'center', marginTop: space.lg }}>Séance terminée</Txt>
        <Txt v="body" style={{ color: 'rgba(255,255,255,0.75)', textAlign: 'center', marginTop: 4 }}>Bien joué. Tes charges sont gardées pour la prochaine fois.</Txt>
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
        <View style={{ alignSelf: 'stretch', marginTop: space.lg }}>
          {exercises.map((name) => {
            const s = log.filter((x) => x.ex === name);
            const best = Math.max(...s.map((x) => x.kg));
            return (
              <View key={name} style={st.sumRow}>
                <Txt v="label" style={{ color: colors.white, flex: 1 }}>{name}</Txt>
                <Txt v="label" style={{ color: 'rgba(255,255,255,0.7)' }}>{s.length} × {best ? `${fmtNumber(best)} kg` : `${s[0].reps}`}</Txt>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <View style={st.foot}>
        <PressableScale accessibilityRole="button" onPress={onValidate} style={[st.cta, { backgroundColor: colors.brand }]}>
          <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 16 }}>{gymDone ? 'Terminer' : 'Valider ma quête Salle'}</Txt>
        </PressableScale>
      </View>
      <Confetti burst={burst} palette={['#FFFFFF', '#F2B544', colors.brandLight, colors.brand]} originY={0.2} />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.sm, gap: 12 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  segments: { flexDirection: 'row', gap: 6, paddingHorizontal: space.lg, marginTop: space.md },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  work: { backgroundColor: colors.white, borderRadius: 28, padding: space.xl },
  exIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  setDots: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.md },
  setDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.line },
  stepper: { marginTop: space.xl, alignItems: 'center', gap: 6, backgroundColor: colors.bg, borderRadius: 22, paddingVertical: space.lg },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 18, padding: 14, marginBottom: 8, borderWidth: 2, borderColor: 'transparent' },
  listDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  restWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  kicker: { letterSpacing: 2, fontFamily: fonts.semibold, color: colors.brand, marginBottom: space.lg },
  restBtns: { flexDirection: 'row', gap: 12, marginTop: space.xl },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, borderRadius: 999, paddingHorizontal: 20, minHeight: 48 },
  nextCard: { alignSelf: 'stretch', backgroundColor: colors.white, borderRadius: 22, padding: space.lg, marginTop: space.xl },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, paddingBottom: space.xl },
  cta: { flexDirection: 'row', gap: 8, backgroundColor: colors.dark, borderRadius: 999, minHeight: 58, alignItems: 'center', justifyContent: 'center' },
  trophy: { width: 180, height: 180, borderRadius: 90, alignItems: 'center', justifyContent: 'flex-end', marginTop: space.xl },
  sumStats: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: space.xl },
  sumStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 14, alignItems: 'center' },
  sumRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.15)' },
});
