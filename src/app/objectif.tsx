import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { Button, Choice, ChoiceGroup, Field, Stepper, Txt } from '@/components/ui';
import { fmtNumber } from '@/lib/profile';
import type { Mode, Period } from '@/lib/trackers';
import { useApp } from '@/store/app';
import { colors, domains, fonts, space, type DomainId } from '@/theme';

const UNITS = ['fois', 'min', 'pages', 'verres', 'km', 'pas'];

/** Idées de départ : un appui remplit tout, on ajuste ensuite. */
const IDEAS: { label: string; unit: string; target: number; period: Period; mode: Mode; domain: DomainId }[] = [
  { label: 'Lecture', unit: 'pages', target: 20, period: 'jour', mode: 'auMoins', domain: 'esprit' },
  { label: 'Marche', unit: 'pas', target: 8000, period: 'jour', mode: 'auMoins', domain: 'corps' },
  { label: 'Méditation', unit: 'min', target: 10, period: 'jour', mode: 'auMoins', domain: 'esprit' },
  { label: 'Course', unit: 'km', target: 10, period: 'semaine', mode: 'auMoins', domain: 'corps' },
  { label: 'Sucreries', unit: 'fois', target: 2, period: 'semaine', mode: 'auPlus', domain: 'corps' },
  { label: 'Langue étrangère', unit: 'min', target: 15, period: 'jour', mode: 'auMoins', domain: 'esprit' },
];

/** Création d'un objectif perso : ce que je veux suivre, combien, à quel rythme. */
export default function NewGoal() {
  const addCustomGoal = useApp((s) => s.addCustomGoal);
  const [label, setLabel] = useState('');
  const [unit, setUnit] = useState('fois');
  const [target, setTarget] = useState(1);
  const [period, setPeriod] = useState<Period>('jour');
  const [mode, setMode] = useState<Mode>('auMoins');
  const [domain, setDomain] = useState<DomainId>('esprit');
  const [err, setErr] = useState<string | null>(null);

  const step = unit === 'pas' ? 500 : target >= 50 ? 5 : 1;
  const create = () => {
    const name = label.trim();
    if (name.length < 2) {
      setErr('Donne un nom à ton objectif.');
      return;
    }
    const id = addCustomGoal({ label: name.slice(0, 24), unit, target, period, mode, domain });
    router.dismissTo({ pathname: '/(tabs)/journal', params: { t: id } });
  };

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={st.head}>
          <Txt v="h2">Objectif perso</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={() => router.back()} style={st.close}>
            <Glyph name="close" size={20} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
          <Txt v="small">Tout ce que tu veux suivre, chaque jour ou chaque semaine.</Txt>
          <ScrollView horizontal style={{ flexGrow: 0, marginHorizontal: -space.xl, marginTop: space.md }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl }} showsHorizontalScrollIndicator={false}>
            {IDEAS.map((i) => (
              <Pressable
                key={i.label}
                accessibilityRole="button"
                onPress={() => {
                  setLabel(i.label);
                  setUnit(i.unit);
                  setTarget(i.target);
                  setPeriod(i.period);
                  setMode(i.mode);
                  setDomain(i.domain);
                  setErr(null);
                }}
                style={st.idea}
              >
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>{i.label}</Txt>
              </Pressable>
            ))}
          </ScrollView>

          <Field label="Nom" value={label} onChangeText={(v) => { setLabel(v); setErr(null); }} placeholder="Ex. Lecture, eau, pas, sport…" maxLength={24} error={err ?? undefined} />

          <Txt v="label" style={st.label}>Unité</Txt>
          <ChoiceGroup>
            {UNITS.map((u) => (
              <Choice key={u} label={u} selected={unit === u} onPress={() => setUnit(u)} />
            ))}
          </ChoiceGroup>

          <Txt v="label" style={st.label}>Rythme</Txt>
          <ChoiceGroup>
            <Choice label="Par jour" selected={period === 'jour'} onPress={() => setPeriod('jour')} />
            <Choice label="Par semaine" selected={period === 'semaine'} onPress={() => setPeriod('semaine')} />
          </ChoiceGroup>

          <Txt v="label" style={st.label}>Sens</Txt>
          <ChoiceGroup>
            <Choice label="Au moins" hint="Lire, marcher, boire…" selected={mode === 'auMoins'} onPress={() => setMode('auMoins')} />
            <Choice label="Au plus" hint="Écran, sucre, cigarettes…" selected={mode === 'auPlus'} onPress={() => setMode('auPlus')} />
          </ChoiceGroup>

          <Stepper
            label={mode === 'auPlus' ? 'Limite' : 'Objectif'}
            hint={`${period === 'jour' ? 'par jour' : 'par semaine'}`}
            value={target}
            display={`${fmtNumber(target)} ${unit}`}
            min={step}
            max={unit === 'pas' ? 50000 : 1000}
            step={step}
            onChange={setTarget}
          />

          <Txt v="label" style={st.label}>Domaine</Txt>
          <ChoiceGroup>
            {(Object.keys(domains) as DomainId[]).map((d) => (
              <Choice key={d} label={domains[d].label} color={domains[d].color} selected={domain === d} onPress={() => setDomain(d)} />
            ))}
          </ChoiceGroup>
        </ScrollView>
        <View style={st.foot}>
          <Button label="Créer l'objectif" onPress={create} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.lg },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.xl, paddingBottom: 40 },
  idea: { paddingHorizontal: 14, minHeight: 40, borderRadius: 999, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: space.xl, marginBottom: space.sm, fontFamily: fonts.semibold },
  foot: { paddingHorizontal: space.xl, paddingBottom: space.md },
});
