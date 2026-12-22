import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Appear, PressableScale } from '@/components/motion';
import { Card, Txt } from '@/components/ui';
import { PlanWeekCard } from '@/features/integrations/PlanWeek';
import { useTraining } from '@/features/training/useTraining';
import { tap } from '@/lib/device';
import { MUSCLES, SPLITS, dayMuscles } from '@/lib/exercises';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr } from '@/i18n/tr';

/** Mon programme : choix du split, semaine type, exercices modifiables, lancement d'une séance. */
export default function Programme() {
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const program = useApp((s) => s.program);
  const setSplit = useApp((s) => s.setSplit);
  const { split, recommended, week, next } = useTraining();
  const perWeek = plan?.seances ?? profile.salle.seances ?? 3;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => router.back()} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Txt v="h2">{tr('Mon programme')}</Txt>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Bibliothèque d\'exercices')} onPress={() => router.push('/exercices')} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="search" size={20} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        <Txt v="small" style={{ textAlign: 'center' }}>{tr('{0} séance{1} par semaine · {2} · {3}', perWeek, perWeek > 1 ? 's' : '', profile.salle.niveau || 'Débutant', profile.salle.materiel || tr('Salle complète'))}</Txt>

        {program ? (
          <Card style={{ marginTop: space.lg }}>
            <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Programme importé : {0}', program.title)}</Txt>
            <Txt v="small" style={{ marginTop: 2 }}>{tr('Il reste prioritaire les jours prévus. Le split ci-dessous sert pour tes séances guidées.')}</Txt>
          </Card>
        ) : null}

        <PlanWeekCard />

        <Txt v="h2" style={st.h}>{tr('Choisis ton split')}</Txt>
        <ScrollView horizontal style={{ flexGrow: 0, marginHorizontal: -space.lg }} contentContainerStyle={{ gap: 12, paddingHorizontal: space.lg, paddingVertical: 4 }} showsHorizontalScrollIndicator={false}>
          {SPLITS.map((sp) => {
            const on = sp.id === split.id;
            return (
              <PressableScale
                key={sp.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  setSplit(sp.id);
                }}
                style={[st.split, glassHost, on && st.splitOn]}
              >
                {on ? null : <GlassBg radius={24} />}
                <View style={st.splitTop}>
                  <Txt v="caption" style={{ color: on ? 'rgba(255,255,255,0.75)' : colors.muted, fontFamily: fonts.semibold }}>{tr('{0} j / sem.', sp.perWeek.join(' ou '))}</Txt>
                  {sp.id === recommended.id ? (
                    <View style={[st.badge, on && { backgroundColor: colors.white }]}>
                      <Txt v="caption" style={{ color: on ? colors.onPastel : colors.white, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 }}>{tr('Conseillé')}</Txt>
                    </View>
                  ) : null}
                </View>
                <Txt v="h3" style={[{ marginTop: 6 }, on && { color: colors.white }]}>{sp.name}</Txt>
                <Txt v="small" style={[{ marginTop: 4 }, on && { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={3}>{sp.description}</Txt>
                <Txt v="caption" style={[{ marginTop: 'auto', fontFamily: fonts.semibold }, on ? { color: colors.white } : { color: colors.accent }]}>{sp.days.map((d) => d.name).join(' · ')}</Txt>
              </PressableScale>
            );
          })}
        </ScrollView>

        <Txt v="h2" style={st.h}>{tr('Ta semaine type')}</Txt>
        <Txt v="small">{tr('Touche un exercice pour le changer. Les séances s’enchaînent dans l’ordre.')}</Txt>
        {week.map((s, i) => (
          <Appear key={`${split.id}-${i}`} index={i}>
            <Card style={{ marginTop: space.md }}>
              <View style={st.dayHead}>
                <View style={{ flex: 1 }}>
                  <Txt v="caption" style={{ fontFamily: fonts.semibold }}>{tr('Jour {0}', i + 1)}</Txt>
                  <Txt v="h3">{s.name}</Txt>
                </View>
                {i === next ? (
                  <View style={st.nextBadge}>
                    <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold }}>{tr('Prochaine')}</Txt>
                  </View>
                ) : null}
              </View>
              <View style={st.muscles}>
                {dayMuscles(split.days[i]).map((m) => (
                  <View key={m} style={st.muscle}>
                    <Txt v="caption" style={{ color: colors.ink }}>{MUSCLES[m]}</Txt>
                  </View>
                ))}
              </View>
              {s.exercises.map((e, j) => (
                <Pressable
                  key={`${e.exId}-${j}`}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Changer {0}', e.name)}
                  onPress={() => router.push({ pathname: '/exercices', params: { pick: `${split.id}:${i}:${j}`, muscle: e.muscle } })}
                  style={st.exRow}
                >
                  <Txt v="body" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{e.name}</Txt>
                  <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('{0} × {1}', e.sets, e.reps)}</Txt>
                  <Glyph name="pencil" size={14} color={colors.muted} />
                </Pressable>
              ))}
              <PressableScale accessibilityRole="button" onPress={() => router.push({ pathname: '/seance', params: { day: String(i) } })} style={st.start}>
                <Glyph name="play" size={16} color={colors.white} filled />
                <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{tr('Commencer {0}', s.name)}</Txt>
              </PressableScale>
            </Card>
          </Appear>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.lg, paddingBottom: 60, paddingTop: space.sm },
  h: { marginTop: space.xl, marginBottom: space.sm },
  split: { width: 230, minHeight: 190, borderRadius: 24, padding: space.lg },
  splitOn: { backgroundColor: colors.dark },
  splitTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { backgroundColor: colors.brand, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  dayHead: { flexDirection: 'row', alignItems: 'center' },
  nextBadge: { backgroundColor: colors.brand, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  muscles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm, marginBottom: space.sm },
  muscle: { backgroundColor: colors.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 44 },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.dark, borderRadius: 999, minHeight: 48, marginTop: space.md },
});
