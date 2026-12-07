import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { IllusBackdrop, Illustration } from '@/components/illustrations';
import { Button, Field, Txt } from '@/components/ui';
import { useApp } from '@/store/app';
import { colors, fonts, radius, space } from '@/theme';

const n = (v: string) => {
  const x = parseFloat(v.replace(',', '.'));
  return Number.isFinite(x) && x >= 0 ? x : 0;
};

/** Ajouter un repas. L'illustration annonce le scan par IA (phase Nutrition) ; l'ajout rapide marche déjà. */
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
    <SafeAreaView style={st.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: space.xl }} keyboardShouldPersistTaps="handled">
          <IllusBackdrop id="repas" style={[st.hero, { alignItems: 'center', justifyContent: 'flex-end' }]}>
            <Illustration id="repas" height={230} />
            {[
              { t: '620 kcal', top: '14%', left: '6%' },
              { t: '95 kcal', top: '30%', left: '70%' },
              { t: '0 kcal', top: '8%', left: '60%' },
            ].map((b) => (
              <View key={b.t} style={[st.bubble, { top: b.top as `${number}%`, left: b.left as `${number}%` }]}>
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>{b.t}</Txt>
                <View style={st.pin} />
              </View>
            ))}
          </IllusBackdrop>
          <View style={st.body}>
            <Txt v="display" style={{ textAlign: 'center' }}>Ton repas, décodé par l’IA</Txt>
            <Txt v="body" style={{ textAlign: 'center', color: colors.muted, marginTop: 8 }}>
              Prends ton assiette en photo : Liberate reconnaît le plat et calcule les calories. Arrive avec la prochaine version.
            </Txt>
            <View style={st.soon}>
              {['Photo', 'Code-barres', 'Voix'].map((m) => (
                <View key={m} style={st.soonItem}>
                  <Glyph name="lock" size={14} color={colors.muted} />
                  <Txt v="caption">{m}</Txt>
                </View>
              ))}
            </View>

            <Txt v="h2" style={{ marginTop: space.xxl }}>Ajout rapide</Txt>
            <Field label="Nom du repas" value={label} onChangeText={setLabel} placeholder="ex. Poulet riz légumes" maxLength={60} />
            <Field label="Calories (kcal)" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" placeholder="ex. 650" error={kcal && !kcalOk ? 'Entre une valeur entre 1 et 5 000 kcal.' : undefined} />
            <View style={st.row}>
              <View style={{ flex: 1 }}><Field label="Protéines (g)" value={p} onChangeText={setP} keyboardType="decimal-pad" placeholder="0" /></View>
              <View style={{ flex: 1 }}><Field label="Glucides (g)" value={g} onChangeText={setG} keyboardType="decimal-pad" placeholder="0" /></View>
              <View style={{ flex: 1 }}><Field label="Lipides (g)" value={l} onChangeText={setL} keyboardType="decimal-pad" placeholder="0" /></View>
            </View>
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
  hero: { height: 300, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 },
  bubble: { position: 'absolute', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  pin: { position: 'absolute', bottom: -14, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, borderWidth: 2, borderColor: colors.white },
  body: { paddingHorizontal: space.xl, paddingTop: space.xl },
  soon: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: space.lg },
  soonItem: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  row: { flexDirection: 'row', gap: 10 },
  foot: { paddingHorizontal: space.xl, paddingTop: space.sm },
});
