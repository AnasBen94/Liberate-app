import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { SegmentGauge } from '@/components/gauge';
import { Scene } from '@/components/scene';
import { Appear, useCountUp } from '@/components/motion';
import { Card, Txt } from '@/components/ui';
import { fmtNumber } from '@/lib/profile';
import { useApp } from '@/store/app';
import { colors, fonts, radius, shadow, space } from '@/theme';

const fmtDay = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export default function Journal() {
  const { width } = useWindowDimensions();
  const meals = useApp((s) => s.meals);
  const plan = useApp((s) => s.plan);
  const removeMeal = useApp((s) => s.removeMeal);
  const goal = plan?.kcal ?? 2000;
  const total = meals.reduce((a, m) => a + m.kcal, 0);
  const totalShown = useCountUp(total, 900);
  const size = Math.min(width - 2 * space.lg, 330);

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        <View style={st.head}>
          <View style={st.roundBtn}><Txt v="label" style={{ fontFamily: fonts.semibold }}>{fmtDay()}</Txt></View>
          <Txt v="h3">Journal</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Demander au coach" onPress={() => router.push('/coach')} style={st.roundBtn}>
            <Glyph name="spark" size={18} color={colors.brand} />
          </Pressable>
        </View>

        <View style={{ alignItems: 'center', marginTop: space.xl }}>
          <SegmentGauge value={total / goal} size={size}>
            <Glyph name="flame" size={22} color={colors.brand} />
            <Txt v="small" style={{ color: colors.ink, marginTop: 4 }}>Aujourd'hui</Txt>
            <Txt v="display" style={{ fontSize: 40, lineHeight: 46 }}>{fmtNumber(totalShown)} kcal</Txt>
            <Txt v="label" style={{ color: colors.brand }}>Objectif {fmtNumber(goal)} kcal</Txt>
          </SegmentGauge>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Ajouter un repas" onPress={() => router.push('/add-meal')} style={st.addBar}>
          <Glyph name="plus" size={26} color={colors.dark} />
        </Pressable>

        {meals.length === 0 ? (
          <Card style={{ marginTop: space.md }}>
            <Txt v="h3">Rien de noté pour l'instant</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>Note ton prochain repas : ça prend dix secondes et ça valide ta quête du jour.</Txt>
          </Card>
        ) : (
          [...meals].reverse().map((m, i) => (
            <Appear key={m.id} index={i}>
            <Card style={st.meal}>
              <View style={st.mealTop}>
                <Scene kind="food" style={st.thumb} />
                <View style={{ flex: 1 }}>
                  <Txt v="h3" numberOfLines={1}>{m.label}</Txt>
                  <Txt v="small" style={{ color: colors.ink }}>{new Date(m.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt v="title">{fmtNumber(m.kcal)} kcal</Txt>
                  <Txt v="label" style={{ color: colors.brand }}>{Math.round((m.kcal / goal) * 100)} % de l'objectif</Txt>
                </View>
              </View>
              <View style={st.macros}>
                {[
                  ['Protéines', m.proteinesG],
                  ['Glucides', m.glucidesG],
                  ['Lipides', m.lipidesG],
                ].map(([l, v]) => (
                  <View key={l as string}>
                    <Txt v="small">{l as string}</Txt>
                    <Txt v="label" style={{ fontFamily: fonts.semibold }}>{Math.round(v as number)} g</Txt>
                  </View>
                ))}
                <View style={{ flex: 1 }} />
                <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${m.label}`} onPress={() => removeMeal(m.id)} style={st.del} hitSlop={6}>
                  <Txt v="label" style={{ color: colors.muted }}>✕</Txt>
                </Pressable>
              </View>
            </Card>
            </Appear>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: 130 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.md },
  roundBtn: { minWidth: 56, height: 56, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, ...shadow },
  addBar: { marginTop: space.md, height: 64, borderRadius: radius.xl, backgroundColor: '#E9E5EF', alignItems: 'center', justifyContent: 'center' },
  meal: { marginTop: space.md },
  mealTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: 32 },
  macros: { flexDirection: 'row', alignItems: 'flex-end', gap: 24, marginTop: space.lg },
  del: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
