import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, BadgeGlyph, Glyph, Ring } from '@/components/brand';
import { Card, ProgressBar, Txt } from '@/components/ui';
import { RewardSheet } from '@/features/today/RewardSheet';
import { QuestRow } from '@/features/today/QuestRow';
import { success } from '@/lib/device';
import { weekPlan, weekdayOf } from '@/lib/organizer';
import { fmtNumber, fmtTime } from '@/lib/profile';
import { BADGES, stageName, xpNeeded } from '@/lib/progression';
import { questsFor } from '@/lib/quests';
import { useApp, type QuestOutcome } from '@/store/app';
import { colors, domains, fonts, radius, space } from '@/theme';

const today = () => {
  const s = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export default function Today() {
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const coach = useApp((s) => s.coach);
  const xp = useApp((s) => s.xp);
  const level = useApp((s) => s.level);
  const streak = useApp((s) => s.streak);
  const badges = useApp((s) => s.badges);
  const done = useApp((s) => s.done);
  const meals = useApp((s) => s.meals);
  const premium = useApp((s) => s.premium);
  const irlPlans = useApp((s) => s.irlPlans);
  const program = useApp((s) => s.program);
  const timetable = useApp((s) => s.timetable);
  const day = useApp((s) => s.day);
  const completeQuest = useApp((s) => s.completeQuest);
  const rollDay = useApp((s) => s.rollDay);
  const [outcome, setOutcome] = useState<QuestOutcome | null>(null);

  useFocusEffect(useCallback(() => rollDay(), [rollDay]));

  const quests = useMemo(
    () => (plan ? questsFor(profile, plan, irlPlans.filter((pl) => pl.day === day), { program, timetable }) : []),
    [profile, plan, irlPlans, day, program, timetable],
  );
  const eaten = meals.reduce((a, m) => a + m.kcal, 0);
  const macros = meals.reduce((a, m) => ({ p: a.p + m.proteinesG, g: a.g + m.glucidesG, l: a.l + m.lipidesG }), { p: 0, g: 0, l: 0 });
  const need = xpNeeded(level);
  const session = useMemo(() => {
    if (!plan || (!program && !timetable)) return null;
    return weekPlan({ program, timetable, seances: plan.seances }).find((w) => w.day === weekdayOf())?.session ?? null;
  }, [plan, program, timetable]);
  const firstDay = xp === 0 && level === 1 && done.length === 0;

  const onQuest = (id: string) => {
    const r = completeQuest(id);
    if (r) {
      success();
      setOutcome(r);
    }
  };

  if (!plan) return null;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body}>
        <View style={st.header}>
          <View style={st.who}>
            <AppIcon size={44} />
            <View style={{ flex: 1 }}>
              <Txt v="title" numberOfLines={1}>Salut, {profile.prenom || 'toi'}</Txt>
              <Txt v="small">{today()}</Txt>
            </View>
          </View>
          <View style={st.streak} accessibilityLabel={`Série de ${streak} jours`}>
            <Glyph name="flame" size={16} color={colors.brand} />
            <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold }}>{streak} j</Txt>
          </View>
        </View>

        <Card style={st.levelCard}>
          <Ring value={xp / need}>
            <Txt v="display" style={{ lineHeight: 40 }}>{level}</Txt>
            <Txt v="caption">niveau</Txt>
          </Ring>
          <View style={{ flex: 1 }}>
            <Txt v="h2">{stageName(level)}</Txt>
            <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold, marginTop: 2 }}>{xp} / {need} XP</Txt>
            <View style={st.badges}>
              {badges.length ? (
                badges.map((b) => (
                  <View key={b} style={[st.badge, { backgroundColor: BADGES[b].color }]} accessibilityLabel={BADGES[b].label}>
                    <BadgeGlyph id={b} />
                  </View>
                ))
              ) : (
                <Txt v="caption">Tes badges apparaîtront ici</Txt>
              )}
            </View>
          </View>
        </Card>

        <View style={st.coach}>
          <View style={st.coachAv}><Glyph name="spark" size={18} color={colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Txt v="caption" style={{ fontFamily: fonts.semibold }}>Ton coach Liberate</Txt>
            <Txt v="body" style={{ fontSize: 15, lineHeight: 22 }}>{coach}</Txt>
            <View style={st.coachActions}>
              <Pressable accessibilityRole="button" onPress={() => router.push('/coach')} style={st.coachBtn}>
                <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>Parler au coach</Txt>
              </Pressable>
              {!program || !timetable ? (
                <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/coach', params: { import: '1' } })} style={st.coachBtnGhost}>
                  <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold }}>Importer un document</Txt>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        {session && session.exercises.length > 0 ? (
          <Card style={{ marginTop: space.md }}>
            <View style={st.kcalRow}>
              <Txt v="h3">{session.name}</Txt>
              <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold }}>{fmtTime(session.at)}</Txt>
            </View>
            {session.exercises.slice(0, 6).map((e) => (
              <View key={e.name} style={st.exRow}>
                <Txt v="body" style={{ flex: 1, fontSize: 15 }}>{e.name}</Txt>
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>{e.sets ? `${e.sets} × ${e.reps ?? '?'}` : e.reps ?? ''}</Txt>
              </View>
            ))}
            {session.exercises.length > 6 ? <Txt v="caption" style={{ marginTop: 6 }}>+ {session.exercises.length - 6} exercices</Txt> : null}
          </Card>
        ) : null}

        <View style={st.sectionHead}>
          <Txt v="h2">Quêtes du jour</Txt>
          <Txt v="small">{quests.filter((q) => done.includes(q.id)).length} / {quests.length}</Txt>
        </View>
        {quests.map((q, k) => (
          <QuestRow key={q.id} q={q} done={done.includes(q.id)} highlight={firstDay && k === 0} onPress={() => onQuest(q.id)} />
        ))}

        <View style={st.sectionHead}>
          <Txt v="h2">Calories</Txt>
          <Txt v="small">objectif {fmtNumber(plan.kcal)} kcal</Txt>
        </View>
        <Card>
          <View style={st.kcalRow}>
            <View>
              <Txt v="display">{fmtNumber(Math.max(0, plan.kcal - eaten))}</Txt>
              <Txt v="small">kcal restantes</Txt>
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push('/add-meal')} style={st.addBtn}>
              <Glyph name="plus" size={20} color={colors.white} />
              <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>Repas</Txt>
            </Pressable>
          </View>
          <View style={{ marginTop: space.md }}>
            <ProgressBar value={eaten / plan.kcal} color={domains.corps.color} />
          </View>
          <View style={st.macros}>
            {[
              ['Protéines', macros.p, plan.proteinesG, domains.corps.color],
              ['Glucides', macros.g, plan.glucidesG, domains.esprit.color],
              ['Lipides', macros.l, plan.lipidesG, domains.fun.color],
            ].map(([l, v, t, c]) => (
              <View key={l as string} style={{ flex: 1 }}>
                <Txt v="caption">{l as string}</Txt>
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>{Math.round(v as number)} / {t as number} g</Txt>
                <View style={{ marginTop: 4 }}><ProgressBar value={(v as number) / (t as number)} color={c as string} height={5} /></View>
              </View>
            ))}
          </View>
          {!premium ? (
            <Pressable onPress={() => router.push('/paywall')} style={st.premiumHint}>
              <Glyph name="lock" size={16} color={colors.brand} />
              <Txt v="caption" style={{ color: colors.brand, flex: 1 }}>Scan photo et saisie vocale avec Premium</Txt>
            </Pressable>
          ) : null}
        </Card>
      </ScrollView>

      <RewardSheet outcome={outcome} onClose={() => setOutcome(null)} />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: space.md, paddingBottom: space.md },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.brandSoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  levelCard: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12, minHeight: 30, alignItems: 'center' },
  badge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  coach: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: space.md, backgroundColor: colors.card, borderRadius: radius.xl, padding: space.lg },
  coachActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  coachBtn: { backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  coachBtnGhost: { backgroundColor: colors.brandSoft, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.line },
  coachAv: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: space.xxl, marginBottom: space.xs },
  kcalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 44 },
  macros: { flexDirection: 'row', gap: 14, marginTop: space.lg },
  premiumHint: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
});
