import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Txt } from '@/components/ui';
import { fmtNumber } from '@/lib/profile';
import { useApp } from '@/store/app';
import { colors, space } from '@/theme';

export default function Journal() {
  const meals = useApp((s) => s.meals);
  const plan = useApp((s) => s.plan);
  const removeMeal = useApp((s) => s.removeMeal);
  const total = meals.reduce((a, m) => a + m.kcal, 0);

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body}>
        <Txt v="title" style={{ marginTop: space.md }}>Journal</Txt>
        <Txt v="small">Aujourd'hui · {fmtNumber(total)} kcal sur {fmtNumber(plan?.kcal ?? 0)}</Txt>

        {meals.length === 0 ? (
          <Card style={{ marginTop: space.xl, alignItems: 'flex-start' }}>
            <Txt v="h3">Rien de noté pour l'instant</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>Note ton prochain repas : ça prend dix secondes et ça valide ta quête du jour.</Txt>
            <Button label="Ajouter un repas" kind="secondary" onPress={() => router.push('/add-meal')} style={{ marginTop: space.lg, alignSelf: 'stretch' }} />
          </Card>
        ) : (
          <View style={{ marginTop: space.lg }}>
            {meals.map((m) => (
              <View key={m.id} style={st.row}>
                <View style={{ flex: 1 }}>
                  <Txt v="label">{m.label}</Txt>
                  <Txt v="small">
                    {new Date(m.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · P {Math.round(m.proteinesG)} g · G {Math.round(m.glucidesG)} g · L {Math.round(m.lipidesG)} g
                  </Txt>
                </View>
                <Txt v="label">{fmtNumber(m.kcal)} kcal</Txt>
                <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${m.label}`} onPress={() => removeMeal(m.id)} style={st.del}>
                  <Txt v="label" style={{ color: colors.muted }}>✕</Txt>
                </Pressable>
              </View>
            ))}
            <Button label="Ajouter un repas" kind="secondary" onPress={() => router.push('/add-meal')} style={{ marginTop: space.lg }} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  del: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
