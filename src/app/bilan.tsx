import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { summarizeWeek } from '@/features/review/week';
import { itemEnter } from '@/features/welcome/kit';
import { questDomain } from '@/features/welcome/content';
import { DUO_QUESTS, type DuoQuestId } from '@/lib/duo';
import { fmtLife, questMinutes } from '@/lib/life';
import { localDay } from '@/lib/progression';
import { questsFor } from '@/lib/quests';
import { useApp } from '@/store/app';
import { QuestArt } from '@/components/quest-art';
import { DOMAIN_ART } from '@/lib/questArt';
import { colors, type DomainId, domainPastel, domains, fonts, space } from '@/theme';
import { tr, locale } from '@/i18n/tr';

const DAY = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DOMAINS: DomainId[] = ['corps', 'esprit', 'liens', 'fun'];

const fmtRange = (week: string) => {
  const [y, m, d] = week.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const end = new Date(y, m - 1, d + 6);
  const f = (x: Date) => x.toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
  return tr('du {0} au {1}', f(start), f(end));
};

/**
 * Bilan de la semaine : ce qui a été fait, pour de vrai (qu'on ouvre par la notification du dimanche
 * ou depuis Progrès). La valeur d'abord, pas la peur de perdre. Une seule question de ressenti.
 */
export default function Bilan() {
  const log = useApp((s) => s.log);
  const history = useApp((s) => s.history);
  const frozenDays = useApp((s) => s.frozenDays);
  const freezes = useApp((s) => s.freezes);
  const streak = useApp((s) => s.streak);
  const showStreaks = useApp((s) => s.settings.showStreaks);
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const answers = useApp((s) => s.reviewAnswers);
  const answer = useApp((s) => s.answerReview);
  const refreshFreezes = useApp((s) => s.refreshFreezes);
  useEffect(() => refreshFreezes(), [refreshFreezes]);

  const today = localDay();
  const w = useMemo(() => summarizeWeek(today, log, history, frozenDays), [today, log, history, frozenDays]);
  const life = w.days.reduce((a, d) => a + (log[d.day] ?? []).reduce((b, id) => b + questMinutes(id), 0), 0);
  const quests = plan ? questsFor(profile, plan) : [];
  const topTitle = w.top ? (quests.find((q) => q.id === w.top!.id)?.title ?? (w.top.id === 'irl' ? tr('Sorties') : (DUO_QUESTS[w.top.id.slice(4) as DuoQuestId]?.title ?? w.top.id))) : null;
  const diff = w.quests - w.prevQuests;
  const max = Math.max(1, ...DOMAINS.map((d) => w.byDomain[d]));
  const suggestion = quests.find((q) => questDomain(q.id) === w.weakest);
  const answered = answers[w.week];

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={st.title}>{tr('Bilan de la semaine')}</Text>
          <Text style={st.sub}>{fmtRange(w.week)}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={st.body}>
        <Animated.View entering={itemEnter(0)} style={st.hero}>
          <Text style={st.big}>{w.quests}</Text>
          <Text style={st.heroText}>{tr('quête{0} faite{1} sur {2} jour{3}', w.quests > 1 ? 's' : '', w.quests > 1 ? 's' : '', w.activeDays, w.activeDays > 1 ? 's' : '')}</Text>
          <Text style={st.heroSmall}>
            {diff > 0 ? tr('{0} de plus que la semaine dernière.', diff) : diff < 0 ? tr('{0} de moins que la semaine dernière, et c’est OK.', -diff) : tr('Autant que la semaine dernière.')}
          </Text>
          {life > 0 ? <Text style={st.heroLife}>{tr('≈ {0} dans la vraie vie (estimation)', fmtLife(life))}</Text> : null}
          <View style={st.week} accessibilityLabel={tr('Jours actifs : {0} sur 7', w.activeDays)}>
            {w.days.map((d, i) => (
              <View key={d.day} style={st.dayCol}>
                <View style={[st.dayDot, d.count > 0 && st.dayOn, d.frozen && st.dayFrozen, d.future && { opacity: 0.35 }]}>
                  {d.frozen ? <Glyph name="snowflake" size={14} color={colors.accent} /> : d.count > 0 ? <Text style={st.dayCount}>{d.count}</Text> : null}
                </View>
                <Text style={st.dayLabel}>{DAY.at(i)}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={itemEnter(1)} style={st.row3}>
          <Stat icon="bolt" value={`${w.xp}`} label={tr('XP gagnés')} />
          {showStreaks ? <Stat icon="flame" value={`${streak}`} label={tr('jours de série')} /> : null}
          {showStreaks ? <Stat icon="snowflake" value={`${freezes}`} label={freezes > 1 ? tr('gels en réserve') : tr('gel en réserve')} /> : null}
        </Animated.View>

        <Animated.View entering={itemEnter(2)} style={st.card}>
          <Text style={st.cardTitle}>{tr('Par domaine')}</Text>
          {DOMAINS.map((d) => (
            <View key={d} style={st.barRow} accessibilityLabel={`${domains[d].label} : ${w.byDomain[d]}`}>
              <View style={[st.barArt, { backgroundColor: domainPastel[d] }]}>
                <QuestArt id={DOMAIN_ART[d]} height={32} />
              </View>
              <Text style={st.barLabel}>{domains[d].label}</Text>
              <View style={st.barTrack}>
                <View style={[st.barFill, { width: `${(w.byDomain[d] / max) * 100}%`, backgroundColor: domainPastel[d] }]} />
              </View>
              <Text style={st.barValue}>{w.byDomain[d]}</Text>
            </View>
          ))}
          {topTitle ? <Text style={st.note}>{tr('Ta régularité de la semaine : « {0} », {1} fois.', topTitle, w.top!.count)}</Text> : null}
        </Animated.View>

        {suggestion ? (
          <Animated.View entering={itemEnter(3)} style={st.card}>
            <Text style={st.cardTitle}>{tr('Pour la semaine prochaine')}</Text>
            <Text style={st.text}>{tr('{0} a été le domaine le plus calme. Une idée : « {1}  ».', domains[w.weakest].label, suggestion.title)}</Text>
          </Animated.View>
        ) : null}

        <Animated.View entering={itemEnter(4)} style={st.card}>
          <Text style={st.cardTitle}>{tr('Gels de série')}</Text>
          <Text style={st.text}>{tr('Un gel couvre automatiquement un jour manqué. Tu en reçois un nouveau chaque lundi (deux si tu as moins de 18 ans), jusqu’à 2 en réserve.')}</Text>
        </Animated.View>

        <Animated.View entering={itemEnter(5)} style={[st.card, { backgroundColor: colors.brandSoft }]}>
          <Text style={st.cardTitle}>{tr('Cette semaine, Liberate t’a-t-il été utile ?')}</Text>
          {answered == null ? (
            <View style={st.answers}>
              <Pressable accessibilityRole="button" onPress={() => answer(w.week, true)} style={[st.answer, { backgroundColor: colors.dark }]}>
                <Text style={[st.answerText, { color: colors.onBrand }]}>{tr('Oui')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => answer(w.week, false)} style={[st.answer, { backgroundColor: colors.surface }]}>
                <Text style={st.answerText}>{tr('Pas vraiment')}</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={st.text} accessibilityLiveRegion="polite">
              {answered ? tr('Merci ! On garde le cap.') : tr('Merci de le dire. Change l’heure de tes rappels ou passe en mode calme dans Réglages, Rappels.')}
            </Text>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ icon, value, label }: { icon: 'bolt' | 'flame' | 'snowflake'; value: string; label: string }) {
  return (
    <View style={st.stat}>
      <Glyph name={icon} size={18} color={colors.accent} />
      <Text style={st.statValue}>{value}</Text>
      <Text style={st.statLabel}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.lg, paddingVertical: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  body: { paddingHorizontal: space.lg, paddingBottom: 48, gap: 14 },
  hero: { backgroundColor: colors.surface, borderRadius: 28, padding: 20, marginTop: 8 },
  big: { fontFamily: fonts.bold, fontSize: 56, lineHeight: 62, color: colors.ink, letterSpacing: -1.5 },
  heroText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  heroSmall: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: 4 },
  heroLife: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: colors.accent, marginTop: 6 },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  dayCol: { alignItems: 'center', gap: 6 },
  dayDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.ringTrack, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.dark },
  dayFrozen: { backgroundColor: colors.brandSoft },
  dayCount: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onBrand },
  dayLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  row3: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 22, padding: 14, gap: 4 },
  statValue: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.muted },
  card: { backgroundColor: colors.surface, borderRadius: 24, padding: 18, gap: 10 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barArt: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  barLabel: { width: 50, fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  barTrack: { flex: 1, height: 14, borderRadius: 7, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  barFill: { height: 14, borderRadius: 7 },
  barValue: { width: 24, textAlign: 'right', fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  answers: { flexDirection: 'row', gap: 10 },
  answer: { flex: 1, minHeight: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  answerText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
});
