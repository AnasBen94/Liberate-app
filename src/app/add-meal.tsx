import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { Button, Field, Txt } from '@/components/ui';
import { useApp } from '@/store/app';
import { colors, radius, space } from '@/theme';

const n = (v: string) => {
  const x = parseFloat(v.replace(',', '.'));
  return Number.isFinite(x) && x >= 0 ? x : 0;
};

/** Ajout rapide d'un repas. Photo IA, code-barres et voix arrivent dans la phase « Nutrition ». */
export default function AddMeal() {
  const addMeal = useApp((s) => s.addMeal);
  const completeQuest = useApp((s) => s.completeQuest);
  const [label, setLabel] = useState('');
  const [kcal, setKcal] = useState('');
  const [p, setP] = useState('');
  const [g, setG] = useState('');
  const [l, setL] = useState('');
  const kcalOk = n(kcal) > 0 && n(kcal) < 5000;

  const save = () => {
    addMeal({ label: label.trim() || 'Repas', kcal: Math.round(n(kcal)), proteinesG: n(p), glucidesG: n(g), lipidesG: n(l) });
    completeQuest('meal');
    router.back();
  };

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
          <Txt v="title">Ajouter un repas</Txt>
          <View style={st.soon}>
            {['Photo', 'Code-barres', 'Voix'].map((m) => (
              <View key={m} style={st.soonItem}>
                <Glyph name="lock" size={16} color={colors.muted} />
                <Txt v="caption">{m}</Txt>
              </View>
            ))}
          </View>
          <Txt v="small" style={{ marginTop: 6 }}>Scan photo, code-barres et voix arrivent avec la prochaine version.</Txt>

          <Field label="Nom du repas" value={label} onChangeText={setLabel} placeholder="ex. Poulet riz légumes" maxLength={60} />
          <Field label="Calories (kcal)" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" placeholder="ex. 650" error={kcal && !kcalOk ? 'Entre une valeur entre 1 et 5 000 kcal.' : undefined} />
          <View style={st.row}>
            <View style={{ flex: 1 }}><Field label="Protéines (g)" value={p} onChangeText={setP} keyboardType="decimal-pad" placeholder="0" /></View>
            <View style={{ flex: 1 }}><Field label="Glucides (g)" value={g} onChangeText={setG} keyboardType="decimal-pad" placeholder="0" /></View>
            <View style={{ flex: 1 }}><Field label="Lipides (g)" value={l} onChangeText={setL} keyboardType="decimal-pad" placeholder="0" /></View>
          </View>
        </ScrollView>
        <View style={st.foot}>
          <Button label="Ajouter" onPress={save} disabled={!kcalOk} />
          <Button kind="link" label="Annuler" onPress={() => router.back()} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: space.xl },
  soon: { flexDirection: 'row', gap: 8, marginTop: space.lg },
  soonItem: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  row: { flexDirection: 'row', gap: 10 },
  foot: { paddingHorizontal: space.xl, paddingBottom: space.sm },
});
