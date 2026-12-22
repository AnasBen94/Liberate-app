import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { BadgeGlyph, Glyph } from '@/components/brand';
import { MyPic } from '@/components/profilePic';
import { DotGrid, WeekFlames } from '@/components/streak';
import { Appear } from '@/components/motion';
import { StageArt } from '@/components/stage';
import { Card, Txt } from '@/components/ui';
import { GOALS } from '@/lib/profile';
import { DETOX_DAYS, detoxDay, detoxOver, detoxSaved, fmtLife, lifeMinutes } from '@/lib/life';
import { BADGES, STAGES, localDay, type BadgeId } from '@/lib/progression';
import { questsFor } from '@/lib/quests';
import { habitStats, lastDays, level as dotLevel, nextMilestone } from '@/lib/streaks';
import { useApp } from '@/store/app';
import { colors, fonts, radius, shadow, space } from '@/theme';
import { tr } from '@/i18n/tr';

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? tr('Bonne nuit') : h < 12 ? tr('Bonjour') : h < 18 ? tr('Bon après-midi') : tr('Bonsoir');
};

export default function Progres() {
  const { width } = useWindowDimensions();
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const level = useApp((s) => s.level);
  const streak = useApp((s) => s.streak);
  const showStreaks = useApp((s) => s.settings.showStreaks);
  const history = useApp((s) => s.history);
  const log = useApp((s) => s.log);
  const detox = useApp((s) => s.detox);
  const today = localDay();
  const life = lifeMinutes(log, today, 7);
  const detoxLine = !detox
    ? tr('Moins d’écran, avec un avant / après')
    : detox.after != null
      ? detoxSaved(detox) > 0 ? tr('{0} récupérées par semaine', fmtLife(detoxSaved(detox) * 7)) : tr('Terminé')
      : detoxOver(detox, today) ? tr('C’est fini : découvre ton avant / après') : tr('Jour {0} sur {1}', detoxDay(detox, today), DETOX_DAYS);
  const badges = useApp((s) => s.badges);

  const goal = nextMilestone(streak);
  const days70 = lastDays(70);
  const values = days70.map((d) => dotLevel(history[d] ?? 0));
  const questsMonth = lastDays(30).reduce((a, d) => a + (log[d]?.length ?? 0), 0);

  // Une carte par habitude : chaque objectif de l'utilisateur, avec sa quête associée.
  const quests = plan ? questsFor(profile, plan) : [];
  const habits = profile.goals.map((g) => {
    const def = GOALS.find((x) => x.id === g)!;
    const q = quests.find((x) => x.domain === def.domain && byGoalQuest[g] === x.id);
    return { goal: g, label: def.label, questId: byGoalQuest[g], title: q?.title ?? def.label, stats: habitStats(log, byGoalQuest[g]) };
  });

  const dot = Math.max(8, Math.floor((Math.min(width, 430) - 2 * space.lg - 2 * space.lg - 13 * 5) / 14));

  return (
    <View style={st.root}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height={420}>
        <Defs>
          <LinearGradient id="progHead" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#B9A2FF" />
            <Stop offset="0.55" stopColor={colors.brand} />
            <Stop offset="1" stopColor="#E0B2FA" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height={420} fill="url(#progHead)" />
      </Svg>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
          <View style={st.head}>
            <View style={st.headRow}>
              <MyPic size={60} ring="rgba(255,255,255,0.5)" badge />
              {showStreaks ? (
                <View style={st.streakPill} accessibilityLabel={tr('Série de {0} jours', streak)}>
                  <Glyph name="flame" size={18} color={colors.onBrand} />
                  <Txt v="h3" style={{ color: colors.onBrand }}>{streak}</Txt>
                </View>
              ) : null}
            </View>
            <Txt v="body" style={{ color: colors.onBrand, marginTop: space.xl }}>{greeting()} {profile.prenom}</Txt>
            <Txt v="title" style={{ color: colors.onBrand, marginTop: 4 }}>{showStreaks ? tr('Garde ta série en vie, un jour à la fois.') : tr('Ta vraie vie, un jour à la fois.')}</Txt>
          </View>

          <View style={st.sheet}>
            <View style={st.handle} />
            {/* Le chiffre qui compte : le temps rendu à la vraie vie, pas celui passé ici. */}
            {life > 0 ? (
              <View style={st.life}>
                <Txt v="caption" style={{ color: colors.accentInk }}>{tr('Rendu à la vraie vie, ces 7 derniers jours')}</Txt>
                <Txt v="display" style={{ color: colors.accentInk }}>≈ {fmtLife(life)}</Txt>
                <Txt v="caption" style={{ color: colors.accentInk }}>{tr('Estimation à partir de tes quêtes')}</Txt>
              </View>
            ) : null}
            {showStreaks ? (
              <>
                <Txt v="title" style={{ textAlign: 'center' }}>{tr('{0} jour{1} de série', streak, streak > 1 ? 's' : '')}</Txt>
                <Txt v="body" style={{ textAlign: 'center', color: colors.muted, marginTop: 4 }}>
                  {streak === 0 ? tr('Valide une quête aujourd’hui pour lancer ta série.') : tr('Plus que {0} jour{1} pour atteindre {2} jours.', goal - streak, goal - streak > 1 ? 's' : '', goal)}
                </Txt>
              </>
            ) : (
              <Txt v="title" style={{ textAlign: 'center' }}>{tr('Niveau {0}', level)}</Txt>
            )}

            <Pressable accessibilityRole="button" onPress={() => router.push('/bilan')} style={st.review}>
              <Glyph name="calendar" size={20} color={colors.accent} />
              <Txt v="h3" style={{ flex: 1 }}>{tr('Bilan de la semaine')}</Txt>
              <Glyph name="next" size={18} color={colors.muted} />
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/defi')} style={[st.review, { marginTop: 10 }]}>
              <Glyph name="phone" size={20} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Txt v="h3">{tr('Défi 14 jours')}</Txt>
                <Txt v="small">{detoxLine}</Txt>
              </View>
              <Glyph name="next" size={18} color={colors.muted} />
            </Pressable>

            <Card style={{ marginTop: space.xl }}>
              <WeekFlames active={(d) => (history[d] ?? 0) > 0} />
              <View style={[st.stats, !showStreaks && { display: 'none' }]}>
                <View style={{ flex: 1 }}>
                  <Txt v="h2">{goal} <Txt v="small">{tr('jours')}</Txt></Txt>
                  <Txt v="small" style={{ color: colors.ink }}>{tr('Prochain palier')}</Txt>
                </View>
                <View style={st.sep} />
                <View style={{ flex: 1 }}>
                  <Txt v="h2" style={{ color: colors.accent }}>{streak} <Txt v="small" style={{ color: colors.accent }}>{tr('jours')}</Txt></Txt>
                  <Txt v="small" style={{ color: colors.accent }}>{tr('Accomplis')}</Txt>
                </View>
              </View>
              <View style={st.line}>
                <Glyph name="check" size={16} color={colors.accent} />
                <Txt v="small" style={{ color: colors.ink }}>{tr('{0} quête{1} validée{2} ces 30 derniers jours', questsMonth, questsMonth > 1 ? 's' : '', questsMonth > 1 ? 's' : '')}</Txt>
              </View>
              <View style={{ marginTop: space.md, alignItems: 'center' }}>
                <DotGrid values={values} cols={14} size={dot} />
              </View>
              <Txt v="caption" style={{ marginTop: 8, textAlign: 'center' }}>{tr('10 dernières semaines · plus c’est vif, plus tu as gagné d’XP')}</Txt>
            </Card>

            {habits.length ? <Txt v="h2" style={st.h}>{tr('Tes habitudes')}</Txt> : null}
            {habits.map((h, i) => (
              <Appear key={h.goal} index={i}>
              <Card style={st.habit}>
                <View style={{ flex: 1 }}>
                  <View style={[st.habitTag, !showStreaks && { display: 'none' }]}>
                    <Glyph name="flame" size={14} color={colors.accent} />
                    <Txt v="caption" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{tr('{0} jour{1} de série', h.stats.streak, h.stats.streak > 1 ? 's' : '')}</Txt>
                  </View>
                  <Txt v="h3" style={{ marginTop: 6 }} numberOfLines={2}>{h.label}</Txt>
                  <Txt v="small" style={{ marginTop: 6, color: colors.ink }}>{h.stats.doneDays}/60 jours</Txt>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 10 }}>
                  <View style={[st.box, h.stats.doneToday && { backgroundColor: colors.brand, borderColor: colors.accent }]}>
                    {h.stats.doneToday ? <Glyph name="check" size={14} color={colors.onBrand} /> : null}
                  </View>
                  <DotGrid values={h.stats.grid.map((v) => (v ? 3 : 0))} cols={7} size={10} gap={4} />
                </View>
              </Card>
              </Appear>
            ))}

            <Txt v="h2" style={st.h}>{tr('Ta métamorphose')}</Txt>
            <Card>
              <View style={st.stageHero}>
                <StageArt level={level} size={120} />
                <View style={{ flex: 1 }}>
                  <Txt v="caption">{tr('Niveau {0}', level)}</Txt>
                  <Txt v="h2">{STAGES[Math.min(level, STAGES.length) - 1]}</Txt>
                  <Txt v="small">{level < STAGES.length ? tr('Prochaine forme : {0}', STAGES[level].toLowerCase()) : tr('Forme finale atteinte')}</Txt>
                </View>
              </View>
              {STAGES.map((s, k) => {
                const reached = k + 1 <= level;
                return (
                  <View key={s} style={st.stage}>
                    <View style={[st.stageDot, reached && { backgroundColor: colors.brand, borderColor: colors.accent }]} />
                    <Txt v="label" style={{ flex: 1, color: reached ? colors.ink : colors.muted, fontFamily: k + 1 === level ? fonts.semibold : fonts.medium }}>{s}</Txt>
                    <Txt v="caption">niv. {k + 1}</Txt>
                  </View>
                );
              })}
            </Card>

            <Txt v="h2" style={st.h}>{tr('Badges')}</Txt>
            <View style={st.badges}>
              {(Object.keys(BADGES) as BadgeId[]).map((b) => {
                const own = badges.includes(b);
                return (
                  <View key={b} style={[st.badge, { opacity: own ? 1 : 0.35 }]}>
                    <View style={[st.badgeIcon, { backgroundColor: own ? BADGES[b].color : '#C9C9D3' }]}><BadgeGlyph id={b} size={22} /></View>
                    <Txt v="caption" style={{ textAlign: 'center', marginTop: 6 }}>{BADGES[b].label.replace(/^Le (badge )?/, '')}</Txt>
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/** Quête associée à chaque objectif (mêmes identifiants que dans lib/quests). */
const byGoalQuest: Record<string, string> = {
  salle: 'gym',
  nutri: 'meal',
  sommeil: 'sleep',
  apprendre: 'learn',
  moral: 'mood',
  famille: 'family',
  amis: 'friend',
  couple: 'couple',
  sortir: 'outing',
  ecran: 'screen',
};

const st = StyleSheet.create({
  life: { backgroundColor: colors.brandSoft, borderRadius: 24, padding: space.lg, marginBottom: space.xl },
  review: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: space.xl, minHeight: 56, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.brandSoft },
  stageHero: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12, marginBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  root: { flex: 1, backgroundColor: colors.bg },
  head: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: 56 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  streakPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 18, minHeight: 52, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.45)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: space.lg, paddingTop: 10, minHeight: 600 },
  handle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.handle, marginBottom: space.lg },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: space.lg, backgroundColor: colors.panel, borderRadius: radius.lg, padding: space.lg },
  sep: { width: 1, alignSelf: 'stretch', backgroundColor: colors.line },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.md },
  h: { marginTop: space.xxl, marginBottom: space.sm },
  habit: { flexDirection: 'row', gap: 14, marginTop: space.md, ...shadow },
  habitTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: colors.handle, alignItems: 'center', justifyContent: 'center' },
  stage: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  stageDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.handle },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badge: { width: 76, alignItems: 'center' },
  badgeIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
