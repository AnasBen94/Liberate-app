import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Aurora } from '@/components/aurora';
import { SegmentGauge } from '@/components/gauge';
import { PressableScale, useCountUp } from '@/components/motion';
import { Card, Txt } from '@/components/ui';
import { CaloriesPanel, CounterPanel, GymPanel, HistoryCard, IllusTip, MoodPanel, SleepPanel, StepsPanel, WeekBars, fmtValue, iconFor } from '@/features/journal/Panels';
import { useToday } from '@/features/today/useToday';
import { tap } from '@/lib/device';
import { fmtHours, fmtTime } from '@/lib/profile';
import { lastDays } from '@/lib/streaks';
import { MOODS, lastWeek, onTimeBed, periodValue, reached, sleepHours, trackersFor, type TrackerDef } from '@/lib/trackers';
import { illusForLabel } from '@/components/illustrations';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, domains, fonts, shadow, space } from '@/theme';

const fmtDay = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/**
 * Journal : un suivi par objectif (calories, sommeil, eau, apprentissage, humeur, salle, liens, sorties, écran)
 * et les objectifs perso. On choisit le suivi en haut ; la jauge, la saisie et l'historique s'adaptent.
 */
export default function Journal() {
  const { width } = useWindowDimensions();
  const { t: wanted } = useLocalSearchParams<{ t?: string }>();
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const customGoals = useApp((s) => s.customGoals);
  const targets = useApp((s) => s.targets);
  const steps = useApp((s) => s.integrations.healthSteps);
  const trackers = useMemo(() => (plan ? trackersFor(profile, plan, customGoals, targets, { steps }) : []), [profile, plan, customGoals, targets, steps]);
  const [sel, setSel] = useState<string | null>(null);

  // Un objectif perso tout juste créé arrive sélectionné.
  const [seen, setSeen] = useState<string | undefined>(undefined);
  if (wanted !== seen && wanted && trackers.some((t) => t.id === wanted)) {
    setSeen(wanted);
    setSel(wanted);
  }

  const def = trackers.find((t) => t.id === sel) ?? trackers[0];
  const size = Math.min(width - 2 * space.lg, 320);

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <Aurora />
      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        <View style={st.head}>
          <View style={[st.roundBtn, glassHost]}>
            <GlassBg radius={20} />
            <Txt v="label" style={{ fontFamily: fonts.semibold }}>{fmtDay()}</Txt>
          </View>
          <Txt v="h3">Journal</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Demander au coach" onPress={() => router.push('/coach')} style={[st.roundBtn, glassHost]}>
            <GlassBg radius={20} />
            <Glyph name="spark" size={18} color={colors.brand} />
          </Pressable>
        </View>

        <ScrollView horizontal style={{ flexGrow: 0, marginHorizontal: -space.lg }} contentContainerStyle={st.chips} showsHorizontalScrollIndicator={false}>
          {trackers.map((t) => {
            const on = t.id === def?.id;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  setSel(t.id);
                }}
                style={[st.chip, glassHost, on && st.chipOn]}
              >
                {on ? null : <GlassBg />}
                <Glyph name={iconFor(t)} size={16} color={on ? colors.white : domains[t.domain].color} />
                <Txt v="label" style={[{ fontFamily: fonts.semibold }, on && { color: colors.white }]}>{t.label}</Txt>
              </Pressable>
            );
          })}
          <Pressable accessibilityRole="button" accessibilityLabel="Créer un objectif perso" onPress={() => router.push('/objectif')} style={[st.chip, st.chipAdd]}>
            <Glyph name="plus" size={16} color={colors.brand} />
            <Txt v="label" style={{ fontFamily: fonts.semibold, color: colors.brand }}>Objectif perso</Txt>
          </Pressable>
        </ScrollView>

        {def ? (
          <Animated.View key={def.id} entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}>
            <Tracker def={def} size={size} />
          </Animated.View>
        ) : (
          <Card style={{ marginTop: space.xl }}>
            <Txt v="h3">Crée ton premier suivi</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>Lecture, eau, pas, méditation… choisis ce que tu veux suivre chaque jour ou chaque semaine.</Txt>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* -------------------------------------------------------------------- un suivi */

function Tracker({ def, size }: { def: TrackerDef; size: number }) {
  const plan = useApp((s) => s.plan);
  const meals = useApp((s) => s.meals);
  const values = useApp((s) => s.tracks[def.id]);
  const sleepLog = useApp((s) => s.sleepLog);
  const log = useApp((s) => s.log);
  const day = useApp((s) => s.day);
  const done = useApp((s) => s.done);
  const completeQuest = useApp((s) => s.completeQuest);
  const removeCustomGoal = useApp((s) => s.removeCustomGoal);
  const showReward = useReward((s) => s.show);
  const { quests } = useToday();
  const c = domains[def.domain].color;

  // Valeur de la période, historique sur 7 jours et « fait aujourd'hui » selon le type de suivi.
  const { value, week, todayLogged, caption } = useMemo(() => {
    switch (def.kind) {
      case 'calories': {
        const v = meals.reduce((a, m) => a + m.kcal, 0);
        return { value: v, week: null, todayLogged: meals.length > 0, caption: "Aujourd'hui" };
      }
      case 'sommeil': {
        const e = sleepLog[day];
        const days = lastDays(7).map((d) => ({ day: d, value: sleepLog[d] ? sleepHours(sleepLog[d]) : 0 }));
        return { value: e ? sleepHours(e) : 0, week: days, todayLogged: !!e, caption: 'Nuit dernière' };
      }
      case 'salle': {
        const days = lastDays(7).map((d) => ({ day: d, value: log[d]?.includes('gym') ? 1 : 0 }));
        const v = periodValue(Object.fromEntries(Object.entries(log).map(([d, ids]) => [d, ids.includes('gym') ? 1 : 0])), 'semaine');
        return { value: v, week: days, todayLogged: !!log[day]?.includes('gym'), caption: 'Cette semaine' };
      }
      case 'humeur': {
        const v = values?.[day] ?? 0;
        return { value: v, week: lastWeek(values), todayLogged: v > 0, caption: "Aujourd'hui" };
      }
      default: {
        const v = periodValue(values, def.period);
        return { value: v, week: lastWeek(values), todayLogged: (values?.[day] ?? 0) > 0, caption: def.period === 'jour' ? "Aujourd'hui" : 'Cette semaine' };
      }
    }
  }, [def, meals, sleepLog, log, values, day]);

  const shown = useCountUp(value, 800);
  const gauge = def.kind === 'humeur' ? value / 5 : value / Math.max(0.01, def.target);

  // La quête liée devient validable quand le suivi le justifie.
  const quest = def.questId ? quests.find((q) => q.id === def.questId) : undefined;
  const eligible = (() => {
    if (!quest || done.includes(quest.id)) return false;
    if (def.kind === 'calories' || def.kind === 'humeur') return todayLogged;
    if (def.kind === 'sommeil') return todayLogged && !!plan && onTimeBed(sleepLog[day].coucher, plan.coucher);
    if (def.period === 'semaine') return todayLogged;
    return reached(def, value);
  })();

  const mood = def.kind === 'humeur' ? MOODS.find((m) => m.value === value) : undefined;

  // Dessin et phrase d'encouragement pour l'eau, les repas, le sommeil et la salle.
  const tip = (() => {
    const left = Math.max(0, def.target - value);
    switch (def.id) {
      case 'eau':
        return { id: 'eau' as const, title: left ? 'Un verre maintenant ?' : 'Bien hydraté !', text: left ? `Encore ${fmtValue(def, left)} pour ta journée.` : "Objectif d'eau atteint aujourd'hui." };
      case 'calories':
        return meals.length
          ? { id: 'repas' as const, title: `${meals.length} repas noté${meals.length > 1 ? 's' : ''}`, text: value <= def.target ? `Il te reste ${fmtValue(def, def.target - value)} aujourd'hui.` : `Tu as dépassé ta limite de ${fmtValue(def, value - def.target)}.` }
          : { id: 'repas' as const, title: 'Rien de noté', text: 'Note ton prochain repas : dix secondes suffisent.' };
      case 'sommeil':
        return { id: 'sommeil' as const, title: todayLogged ? `${fmtHours(value)} cette nuit` : 'Comment as-tu dormi ?', text: `Coucher prévu à ${fmtTime(plan?.coucher ?? 23 * 60)} pour ${fmtHours(def.target)} de sommeil.` };
      case 'salle':
        return { id: 'muscle' as const, title: value >= def.target ? 'Semaine bouclée !' : `${value} séance${value > 1 ? 's' : ''} sur ${def.target}`, text: value >= def.target ? 'Objectif de séances atteint cette semaine.' : 'Lance une séance guidée : charges et repos sont prêts.' };
      case 'humeur':
        return mood
          ? { id: 'meditation' as const, title: `Noté : ${mood.label.toLowerCase()}`, text: 'Merci de prendre ce temps. Reviens demain, même 10 secondes.' }
          : { id: 'meditation' as const, title: 'Une minute pour toi', text: 'Respire profondément trois fois, puis dis comment tu te sens.' };
      case 'apprendre':
        return { id: 'focus' as const, title: left ? `Encore ${fmtValue(def, left)}` : 'Objectif atteint !', text: left ? 'Téléphone dans une autre pièce, un seul sujet, et c\'est parti.' : "Tu as appris aujourd'hui. Résume-le en trois phrases." };
      default: {
        const ill = def.custom ? illusForLabel(def.label) : undefined;
        if (!ill) return null;
        const ok = reached(def, value);
        return { id: ill, title: ok ? (def.mode === 'auPlus' ? 'Sous ta limite' : 'Objectif atteint !') : def.mode === 'auPlus' ? `Limite : ${fmtValue(def, def.target)}` : `Encore ${fmtValue(def, left)}`, text: def.period === 'semaine' ? 'Sur la semaine en cours.' : "Pour aujourd'hui." };
      }
    }
  })();
  const big = def.kind === 'humeur' ? (mood ? mood.label : 'À noter') : fmtValue(def, shown);

  return (
    <View>
      <View style={{ alignItems: 'center', marginTop: space.lg }}>
        <SegmentGauge value={gauge} size={size} warnOver={def.mode === 'auPlus'}>
          <Glyph name={iconFor(def)} size={22} color={c} />
          <Txt v="small" style={{ color: colors.ink, marginTop: 4 }}>{caption}</Txt>
          <Txt v="display" style={{ fontSize: def.unit === 'h' || big.length > 9 ? 32 : 38, lineHeight: 46 }} numberOfLines={1}>{big}</Txt>
          {def.kind === 'humeur' ? null : <TargetEdit def={def} />}
        </SegmentGauge>
      </View>

      {def.kind !== 'calories' && def.kind !== 'humeur' ? (
        <Txt v="small" style={{ textAlign: 'center', marginTop: -6 }}>
          {def.mode === 'auPlus'
            ? value > def.target
              ? `${fmtValue(def, value - def.target)} au-dessus de ta limite`
              : `Encore ${fmtValue(def, def.target - value)} avant ta limite`
            : value >= def.target
              ? 'Objectif atteint, bravo !'
              : `Encore ${fmtValue(def, def.target - value)} ${def.period === 'semaine' ? 'cette semaine' : "aujourd'hui"}`}
        </Txt>
      ) : null}

      {eligible && quest ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => {
            const r = completeQuest(quest.id);
            if (r) showReward(r);
          }}
          style={[st.questBtn, { backgroundColor: c }]}
        >
          <Glyph name="check" size={20} color={colors.white} strokeWidth={2.6} />
          <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }} numberOfLines={1}>Valider « {quest.title} » · +{quest.xp} XP</Txt>
        </PressableScale>
      ) : null}

      {tip ? <IllusTip id={tip.id} title={tip.title} text={tip.text} /> : null}

      {def.kind === 'calories' && plan ? <CaloriesPanel goal={def.target} /> : null}
      {def.kind === 'compteur' ? def.source === 'sante' ? <StepsPanel def={def} /> : <CounterPanel def={def} /> : null}
      {def.kind === 'sommeil' ? <SleepPanel key={day} def={def} /> : null}
      {def.kind === 'humeur' ? <MoodPanel def={def} /> : null}
      {def.kind === 'salle' ? <GymPanel /> : null}

      {week ? (
        <HistoryCard title="7 derniers jours">
          <WeekBars
            days={week}
            color={c}
            target={def.period === 'jour' && def.kind !== 'humeur' ? def.target : undefined}
            fmt={def.kind === 'sommeil' ? fmtHours : def.kind === 'humeur' ? (v) => MOODS.find((m) => m.value === v)?.label ?? 'non noté' : (v) => fmtValue(def, v)}
          />
        </HistoryCard>
      ) : null}

      {def.custom ? (
        <Pressable accessibilityRole="button" onPress={() => removeCustomGoal(def.id)} style={st.remove}>
          <Glyph name="trash" size={16} color={colors.danger} />
          <Txt v="label" style={{ color: colors.danger, fontFamily: fonts.semibold }}>Supprimer cet objectif</Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

/** « Objectif 2 h 00 » : un appui ouvre un réglage rapide. Les calories se règlent depuis le profil (plancher de sécurité). */
function TargetEdit({ def }: { def: TrackerDef }) {
  const setTarget = useApp((s) => s.setTarget);
  const [open, setOpen] = useState(false);
  const step = def.unit === 'h' ? 0.25 : def.unit === 'min' ? 5 : def.unit === 'pas' ? 500 : def.target >= 100 ? 10 : 1;
  const min = def.unit === 'h' ? 5 : step;
  const max = def.unit === 'h' ? 11 : def.target * 10 + step * 10;
  const label = `${def.mode === 'auPlus' ? 'Limite' : 'Objectif'} ${fmtValue(def, def.target)}${def.period === 'semaine' ? ' / sem.' : ''}`;
  if (def.kind === 'calories') return <Txt v="label" style={{ color: colors.brand }}>{label}</Txt>;
  if (!open) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, modifier`} onPress={() => setOpen(true)} style={st.targetPill} hitSlop={8}>
        <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold }}>{label}</Txt>
        <Glyph name="pencil" size={14} color={colors.brand} />
      </Pressable>
    );
  }
  const change = (d: number) => {
    tap();
    setTarget(def.id, Math.max(min, Math.min(max, Math.round((def.target + d) * 100) / 100)));
  };
  return (
    <View style={st.targetEdit}>
      <Pressable accessibilityRole="button" accessibilityLabel="Baisser l'objectif" onPress={() => change(-step)} style={st.tBtn}>
        <Glyph name="minus" size={16} />
      </Pressable>
      <Txt v="label" style={{ fontFamily: fonts.semibold, minWidth: 70, textAlign: 'center' }}>{fmtValue(def, def.target)}</Txt>
      <Pressable accessibilityRole="button" accessibilityLabel="Monter l'objectif" onPress={() => change(step)} style={st.tBtn}>
        <Glyph name="plus" size={16} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Terminer" onPress={() => setOpen(false)} style={[st.tBtn, { backgroundColor: colors.dark }]}>
        <Glyph name="check" size={16} color={colors.white} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: 130 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.md },
  roundBtn: { minWidth: 56, height: 56, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, ...shadow },
  chips: { gap: 8, paddingHorizontal: space.lg, paddingTop: space.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 44, borderRadius: 999, backgroundColor: colors.white },
  chipOn: { backgroundColor: colors.dark },
  chipAdd: { backgroundColor: colors.brandSoft },
  questBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, minHeight: 54, paddingHorizontal: 18, marginTop: space.md },
  targetPill: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  targetEdit: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  tBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  remove: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 52, marginTop: space.lg },
});
