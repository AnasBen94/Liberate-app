import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { CoachButton } from '@/components/coach';
import { GlassBg, glassHost } from '@/components/glass';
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
import { tr, locale } from '@/i18n/tr';

const fmtDay = () => new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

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
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
          <View style={st.head}>
            <View style={[st.roundBtn, glassHost]}>
              <GlassBg radius={20} />
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{fmtDay()}</Txt>
            </View>
            <Txt v="h3">{tr('Journal')}</Txt>
            {/* La place du bouton du coach, posé plus bas par-dessus le défilement. */}
            <View style={st.coachRoom} />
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
                  <Glyph name={iconFor(t)} size={16} color={on ? colors.onBrand : domains[t.domain].color} />
                  <Txt v="label" style={[{ fontFamily: fonts.semibold }, on && { color: colors.onBrand }]}>{t.label}</Txt>
                </Pressable>
              );
            })}
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Créer un objectif perso')} onPress={() => router.push('/objectif')} style={[st.chip, st.chipAdd]}>
              <Glyph name="plus" size={16} color={colors.accent} />
              <Txt v="label" style={{ fontFamily: fonts.semibold, color: colors.accent }}>{tr('Objectif perso')}</Txt>
            </Pressable>
          </ScrollView>

          {def ? (
            <Animated.View key={def.id} entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}>
              <Tracker def={def} size={size} />
            </Animated.View>
          ) : (
            <Card style={{ marginTop: space.xl }}>
              <Txt v="h3">{tr('Crée ton premier suivi')}</Txt>
              <Txt v="small" style={{ marginTop: 4 }}>{tr('Lecture, eau, pas, méditation… choisis ce que tu veux suivre chaque jour ou chaque semaine.')}</Txt>
            </Card>
          )}
        </ScrollView>
        <CoachButton style={st.coachBtn} />
      </View>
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
        return { value: v, week: null, todayLogged: meals.length > 0, caption: tr('Aujourd\'hui') };
      }
      case 'sommeil': {
        const e = sleepLog[day];
        const days = lastDays(7).map((d) => ({ day: d, value: sleepLog[d] ? sleepHours(sleepLog[d]) : 0 }));
        return { value: e ? sleepHours(e) : 0, week: days, todayLogged: !!e, caption: tr('Nuit dernière') };
      }
      case 'salle': {
        const days = lastDays(7).map((d) => ({ day: d, value: log[d]?.includes('gym') ? 1 : 0 }));
        const v = periodValue(Object.fromEntries(Object.entries(log).map(([d, ids]) => [d, ids.includes('gym') ? 1 : 0])), 'semaine');
        return { value: v, week: days, todayLogged: !!log[day]?.includes('gym'), caption: tr('Cette semaine') };
      }
      case 'humeur': {
        const v = values?.[day] ?? 0;
        return { value: v, week: lastWeek(values), todayLogged: v > 0, caption: tr('Aujourd\'hui') };
      }
      default: {
        const v = periodValue(values, def.period);
        return { value: v, week: lastWeek(values), todayLogged: (values?.[day] ?? 0) > 0, caption: def.period === 'jour' ? tr('Aujourd\'hui') : tr('Cette semaine') };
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
        return { id: 'eau' as const, title: left ? tr('Un verre maintenant ?') : tr('Bien hydraté !'), text: left ? tr('Encore {0} pour ta journée.', fmtValue(def, left)) : tr('Objectif d\'eau atteint aujourd\'hui.') };
      case 'calories':
        return meals.length
          ? { id: 'repas' as const, title: tr('{0} repas noté{1}', meals.length, meals.length > 1 ? 's' : ''), text: value <= def.target ? tr('Il te reste {0} aujourd\'hui.', fmtValue(def, def.target - value)) : tr('Tu as dépassé ta limite de {0}.', fmtValue(def, value - def.target)) }
          : { id: 'repas' as const, title: tr('Rien de noté'), text: tr('Note ton prochain repas : dix secondes suffisent.') };
      case 'sommeil':
        return { id: 'sommeil' as const, title: todayLogged ? tr('{0} cette nuit', fmtHours(value)) : tr('Comment as-tu dormi ?'), text: tr('Coucher prévu à {0} pour {1} de sommeil.', fmtTime(plan?.coucher ?? 23 * 60), fmtHours(def.target)) };
      case 'salle':
        return { id: 'muscle' as const, title: value >= def.target ? tr('Semaine bouclée !') : tr('{0} séance{1} sur {2}', value, value > 1 ? 's' : '', def.target), text: value >= def.target ? tr('Objectif de séances atteint cette semaine.') : tr('Lance une séance guidée : charges et repos sont prêts.') };
      case 'humeur':
        return mood
          ? { id: 'meditation' as const, title: tr('Noté : {0}', mood.label.toLowerCase()), text: tr('Merci de prendre ce temps. Reviens demain, même 10 secondes.') }
          : { id: 'meditation' as const, title: tr('Une minute pour toi'), text: tr('Respire profondément trois fois, puis dis comment tu te sens.') };
      case 'apprendre':
        return { id: 'focus' as const, title: left ? tr('Encore {0}', fmtValue(def, left)) : tr('Objectif atteint !'), text: left ? tr('Téléphone dans une autre pièce, un seul sujet, et c\'est parti.') : tr('Tu as appris aujourd\'hui. Résume-le en trois phrases.') };
      default: {
        const ill = def.custom ? illusForLabel(def.label) : undefined;
        if (!ill) return null;
        const ok = reached(def, value);
        return { id: ill, title: ok ? (def.mode === 'auPlus' ? tr('Sous ta limite') : tr('Objectif atteint !')) : def.mode === 'auPlus' ? tr('Limite : {0}', fmtValue(def, def.target)) : tr('Encore {0}', fmtValue(def, left)), text: def.period === 'semaine' ? tr('Sur la semaine en cours.') : tr('Pour aujourd\'hui.') };
      }
    }
  })();
  const big = def.kind === 'humeur' ? (mood ? mood.label : tr('À noter')) : fmtValue(def, shown);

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
              ? tr('{0} au-dessus de ta limite', fmtValue(def, value - def.target))
              : tr('Encore {0} avant ta limite', fmtValue(def, def.target - value))
            : value >= def.target
              ? tr('Objectif atteint, bravo !')
              : tr('Encore {0} {1}', fmtValue(def, def.target - value), def.period === 'semaine' ? tr('cette semaine') : tr("aujourd'hui"))}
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
          <Glyph name="check" size={20} color={colors.onBrand} strokeWidth={2.6} />
          <Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold }} numberOfLines={1}>{tr('Valider « {0} » · +{1} XP', quest.title, quest.xp)}</Txt>
        </PressableScale>
      ) : null}

      {tip ? <IllusTip id={tip.id} title={tip.title} text={tip.text} /> : null}

      {def.kind === 'calories' && plan ? <CaloriesPanel goal={def.target} /> : null}
      {def.kind === 'compteur' ? def.source === 'sante' ? <StepsPanel def={def} /> : <CounterPanel def={def} /> : null}
      {def.kind === 'sommeil' ? <SleepPanel key={day} def={def} /> : null}
      {def.kind === 'humeur' ? <MoodPanel def={def} /> : null}
      {def.kind === 'salle' ? <GymPanel /> : null}

      {week ? (
        <HistoryCard title={tr('7 derniers jours')}>
          <WeekBars
            days={week}
            color={c}
            target={def.period === 'jour' && def.kind !== 'humeur' ? def.target : undefined}
            fmt={def.kind === 'sommeil' ? fmtHours : def.kind === 'humeur' ? (v) => MOODS.find((m) => m.value === v)?.label ?? tr('non noté') : (v) => fmtValue(def, v)}
          />
        </HistoryCard>
      ) : null}

      {def.custom ? (
        <Pressable accessibilityRole="button" onPress={() => removeCustomGoal(def.id)} style={st.remove}>
          <Glyph name="trash" size={16} color={colors.danger} />
          <Txt v="label" style={{ color: colors.danger, fontFamily: fonts.semibold }}>{tr('Supprimer cet objectif')}</Txt>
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
  const label = `${def.mode === 'auPlus' ? tr('Limite') : tr('Objectif')} ${fmtValue(def, def.target)}${def.period === 'semaine' ? ' / sem.' : ''}`;
  if (def.kind === 'calories') return <Txt v="label" style={{ color: colors.accent }}>{label}</Txt>;
  if (!open) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={tr('{0}, modifier', label)} onPress={() => setOpen(true)} style={st.targetPill} hitSlop={8}>
        <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{label}</Txt>
        <Glyph name="pencil" size={14} color={colors.accent} />
      </Pressable>
    );
  }
  const change = (d: number) => {
    tap();
    setTarget(def.id, Math.max(min, Math.min(max, Math.round((def.target + d) * 100) / 100)));
  };
  return (
    <View style={st.targetEdit}>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Baisser l\'objectif')} onPress={() => change(-step)} style={st.tBtn}>
        <Glyph name="minus" size={16} />
      </Pressable>
      <Txt v="label" style={{ fontFamily: fonts.semibold, minWidth: 70, textAlign: 'center' }}>{fmtValue(def, def.target)}</Txt>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Monter l\'objectif')} onPress={() => change(step)} style={st.tBtn}>
        <Glyph name="plus" size={16} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Terminer')} onPress={() => setOpen(false)} style={[st.tBtn, { backgroundColor: colors.dark }]}>
        <Glyph name="check" size={16} color={colors.onBrand} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: 130 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.md },
  coachRoom: { width: 56, height: 56 },
  coachBtn: { top: space.md, right: space.lg },
  roundBtn: { minWidth: 56, height: 56, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, ...shadow },
  chips: { gap: 8, paddingHorizontal: space.lg, paddingTop: space.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 44, borderRadius: 999, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.dark },
  chipAdd: { backgroundColor: colors.brandSoft },
  questBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, minHeight: 54, paddingHorizontal: 18, marginTop: space.md },
  targetPill: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  targetEdit: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  tBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  remove: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 52, marginTop: space.lg },
});
