import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Card, Txt } from '@/components/ui';
import { tap } from '@/lib/device';
import { EQUIP, EXERCISES, MUSCLES, equipFor, type Muscle } from '@/lib/exercises';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr } from '@/i18n/tr';

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Bibliothèque d'exercices : recherche, filtre par muscle et par matériel.
 * Ouverte avec `pick`, elle sert à remplacer un exercice d'une séance du split.
 */
export default function Exercices() {
  const { pick, muscle: m0 } = useLocalSearchParams<{ pick?: string; muscle?: Muscle }>();
  const materiel = useApp((s) => s.profile.salle.materiel);
  const swapExercise = useApp((s) => s.swapExercise);
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(m0 ?? null);
  const [mine, setMine] = useState(true);
  const allowed = equipFor(materiel);

  const list = useMemo(() => {
    const n = norm(q.trim());
    return EXERCISES.filter((e) => (!muscle || e.muscle === muscle) && (!mine || allowed.includes(e.equip)) && (!n || norm(e.name).includes(n) || norm(MUSCLES[e.muscle]).includes(n)));
  }, [q, muscle, mine, allowed]);

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => router.back()} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Txt v="h2">{pick ? tr('Choisis un exercice') : tr('Exercices')}</Txt>
        <View style={{ width: 48 }} />
      </View>

      <View style={[st.search, glassHost]}>
        <GlassBg />
        <Glyph name="search" size={18} color={colors.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder={tr('Rechercher (squat, dos, pompes…)')} placeholderTextColor={colors.muted} style={st.input} accessibilityLabel={tr('Rechercher un exercice')} />
      </View>

      <ScrollView horizontal style={{ flexGrow: 0 }} contentContainerStyle={st.chips} showsHorizontalScrollIndicator={false}>
        {([null, ...(Object.keys(MUSCLES) as Muscle[])] as (Muscle | null)[]).map((k) => {
          const on = muscle === k;
          return (
            <Pressable key={k ?? 'tous'} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); setMuscle(k); }} style={[st.chip, glassHost, on && st.chipOn]}>
              {on ? null : <GlassBg />}
              <Txt v="label" style={[{ fontFamily: fonts.semibold }, on && { color: colors.onBrand }]}>{k ? MUSCLES[k] : tr('Tous')}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={st.countRow}>
        <Txt v="small">{list.length} exercice{list.length > 1 ? 's' : ''}</Txt>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: mine }} onPress={() => setMine(!mine)} style={st.mine} hitSlop={8}>
          <View style={[st.box, mine && { backgroundColor: colors.dark, borderColor: colors.accent }]}>{mine ? <Glyph name="check" size={12} color={colors.onBrand} strokeWidth={3} /> : null}</View>
          <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Mon matériel')}</Txt>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        {list.map((e) => (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            disabled={!pick}
            onPress={() => {
              if (!pick) return;
              tap();
              swapExercise(pick, e.id);
              router.back();
            }}
          >
            <Card style={st.item}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Txt v="label" style={{ fontFamily: fonts.semibold, fontSize: 16 }}>{e.name}</Txt>
                  <Txt v="caption">{MUSCLES[e.muscle]} · {EQUIP[e.equip]}{e.kind === 'poly' ? tr(' · polyarticulaire') : ''}</Txt>
                </View>
                {pick ? <Glyph name="plus" size={20} color={colors.accent} /> : null}
              </View>
              <Txt v="small" style={{ marginTop: 6, color: colors.ink }}>{e.cue}</Txt>
            </Card>
          </Pressable>
        ))}
        {list.length === 0 ? (
          <Card style={st.item}>
            <Txt v="h3">{tr('Aucun exercice')}</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>{tr('Essaie un autre mot, ou décoche « Mon matériel ».')}</Txt>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: space.lg, marginTop: space.md, borderRadius: 999, paddingHorizontal: 18, minHeight: 52 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingVertical: 12 },
  chips: { gap: 8, paddingHorizontal: space.lg, paddingTop: space.md },
  chip: { paddingHorizontal: 16, minHeight: 40, borderRadius: 999, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.dark },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, marginTop: space.md },
  mine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.lg, paddingBottom: 60, paddingTop: space.sm },
  item: { marginTop: space.sm, padding: 14 },
});
