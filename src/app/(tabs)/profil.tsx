import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MyPic } from '@/components/profilePic';
import { titleFor } from '@/lib/identity';
import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { PressableScale } from '@/components/motion';
import { Button, Card, Txt } from '@/components/ui';
import { GOALS, STUDENT, fmtHours, fmtNumber, fmtTime } from '@/lib/profile';
import { stageName } from '@/lib/progression';
import { paywallEnabled } from '@/lib/purchases';
import { useApp } from '@/store/app';
import { QuestArt } from '@/components/quest-art';
import { GOAL_ART } from '@/lib/questArt';
import { colors, domainPastel, fonts, radius, space } from '@/theme';
import { tr, locale } from '@/i18n/tr';

export default function Profil() {
  const p = useApp((s) => s.profile);
  const level = useApp((s) => s.level);
  const plan = useApp((s) => s.plan);
  const premium = useApp((s) => s.premium);
  const trialEndsAt = useApp((s) => s.trialEndsAt);
  const program = useApp((s) => s.program);
  const timetable = useApp((s) => s.timetable);
  const removeDocument = useApp((s) => s.removeDocument);

  const rows: [string, string][] = [
    [tr('Prénom'), p.prenom],
    [tr('Mail'), p.email],
    [tr('Téléphone'), p.tel || tr('non renseigné')],
    [tr('Âge'), p.age ? tr('{0} ans', p.age) : ''],
    [tr('Genre'), p.genre ? tr(p.genre) : ''],
    [tr('Activité'), p.activites.map((a) => tr(a)).join(tr(' et ')) + (p.metier ? ` · ${p.metier}` : '')],
  ];
  if (p.activites.includes(STUDENT)) rows.push([tr('École'), `${p.ecole}${p.niveauEtudes ? ' · ' + tr(p.niveauEtudes) : ''}`]);
  if (p.goals.includes('salle')) rows.push([tr('Salle'), tr(p.salle.nom)]);

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body}>
        <View style={st.titleRow}>
          <Txt v="title">{tr('Profil')}</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Réglages')} onPress={() => router.push('/reglages')} style={[st.gear, glassHost]}>
            <GlassBg />
            <Glyph name="settings" size={22} />
          </Pressable>
        </View>

        <View style={st.me}>
          <PressableScale accessibilityRole="button" accessibilityLabel={tr('Modifier ma photo et mon style')} onPress={() => router.push('/photo')}>
            <MyPic size={120} badge />
            <View style={st.editBadge}>
              <Glyph name="pencil" size={16} color={colors.onBrand} />
            </View>
          </PressableScale>
          <Txt v="h2" style={{ marginTop: space.sm }}>{p.prenom || tr('Toi')}</Txt>
          <Txt v="label" style={{ color: colors.accent }}>{titleFor(p.title, level)}</Txt>
          <Txt v="small">{tr('Niveau {0} · {1}', level, stageName(level))}</Txt>
        </View>

        {paywallEnabled ? (
          <Pressable onPress={() => !premium && router.push('/paywall')} style={[st.premium, premium && { backgroundColor: colors.card }]}>
            <Txt v="h3" style={{ color: premium ? colors.ink : colors.onBrand }}>{premium ? tr('Liberate Premium') : tr('Passer à Premium')}</Txt>
            <Txt v="small" style={{ color: premium ? colors.muted : colors.onBrand }}>
              {premium
                ? trialEndsAt
                  ? tr('Essai gratuit jusqu\'au {0}', new Date(trialEndsAt).toLocaleDateString(locale(), { day: 'numeric', month: 'long' }))
                  : tr('Abonnement actif')
                : tr('Scan photo, coach illimité, programmes complets')}
            </Txt>
          </Pressable>
        ) : null}

        <Txt v="h2" style={st.h}>{tr('Toi')}</Txt>
        <Card style={{ paddingVertical: 4 }}>
          {rows.map(([k, v], i) => (
            <View key={k} style={[st.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
              <Txt v="small">{k}</Txt>
              <Txt v="label" style={st.val}>{v}</Txt>
            </View>
          ))}
        </Card>

        <Txt v="h2" style={st.h}>{tr('Objectifs et plan')}</Txt>
        <View style={st.goals}>
          {p.goals.map((g) => {
            const def = GOALS.find((x) => x.id === g)!;
            return (
              <View key={g} style={[st.goal, { backgroundColor: domainPastel[def.domain] }]}>
                <Text style={st.goalText}>{def.label}</Text>
                <View style={st.goalArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <QuestArt id={GOAL_ART[g]} height={64} />
                </View>
              </View>
            );
          })}
        </View>
        {plan ? (
          <Card style={{ marginTop: space.md, paddingVertical: 4 }}>
            {[
              p.goals.includes('nutri') ? ['Calories', `${fmtNumber(plan.kcal)} kcal`] : null,
              p.goals.includes('salle') ? ['Salle', `${plan.seances} séances / semaine`] : null,
              p.goals.includes('sommeil') ? ['Sommeil', `${fmtHours(plan.sommeilH)} · coucher ${fmtTime(plan.coucher)}`] : null,
              p.goals.includes('apprendre') ? ['Apprentissage', `${plan.apprendreMin} min / jour`] : null,
            ]
              .filter((x): x is string[] => !!x)
              .map(([k, v], i, arr) => (
                <View key={k} style={[st.row, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
                  <Txt v="small">{k}</Txt>
                  <Txt v="label" style={st.val}>{v}</Txt>
                </View>
              ))}
          </Card>
        ) : null}
        <Button label={tr('Modifier mes réponses')} kind="ink" onPress={() => router.push('/edit-profile')} style={{ marginTop: space.lg }} />

        <Txt v="h2" style={st.h}>{tr('Mes documents')}</Txt>
        <Card style={{ paddingVertical: 4 }}>
          {[
            ['Programme de muscu', program ? `${program.title} · ${program.sessions.length} séances` : null, 'programme'] as const,
            ['Emploi du temps', timetable ? `${timetable.blocks.length} créneaux` : null, 'emploi-du-temps'] as const,
          ].map(([label, value, kind], i) => (
            <View key={kind} style={[st.row, i === 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Txt v="label">{label}</Txt>
                <Txt v="small">{value ?? tr('Pas encore importé')}</Txt>
              </View>
              {value ? (
                <Button kind="link" label={tr('Retirer')} onPress={() => removeDocument(kind)} />
              ) : (
                <Button kind="link" label={tr('Importer')} onPress={() => router.push({ pathname: '/coach', params: { import: '1' } })} />
              )}
            </View>
          ))}
        </Card>

        {p.goals.includes('salle') ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/programme')} style={[st.settingsLink, glassHost]}>
            <GlassBg radius={22} />
            <Glyph name="dumbbell" size={20} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Mon programme')}</Txt>
              <Txt v="small">{tr('Split, exercices et séances de la semaine')}</Txt>
            </View>
            <Glyph name="next" size={20} color={colors.muted} />
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => router.push('/connexions')} style={[st.settingsLink, glassHost]}>
          <GlassBg radius={22} />
          <Glyph name="link" size={20} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Connexions')}</Txt>
            <Txt v="small">{tr('Agenda, Santé, Ne pas déranger, rappels')}</Txt>
          </View>
          <Glyph name="next" size={20} color={colors.muted} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/reglages')} style={[st.settingsLink, glassHost]}>
          <GlassBg radius={22} />
          <Glyph name="settings" size={20} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Réglages')}</Txt>
            <Txt v="small">{tr('Rappels, vibrations, données santé, compte')}</Txt>
          </View>
          <Glyph name="next" size={20} color={colors.muted} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  me: { alignItems: 'center', marginTop: space.md },
  editBadge: { position: 'absolute', left: 2, bottom: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.white },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.md },
  gear: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  settingsLink: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 22, padding: space.lg, marginTop: space.xl },
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: 130 },
  premium: { marginTop: space.lg, backgroundColor: colors.brand, borderRadius: radius.xl, padding: space.lg },
  h: { marginTop: space.xxl, marginBottom: space.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  val: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semibold },
  goals: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  goal: { width: '48.3%', minHeight: 128, borderRadius: 24, padding: 14, overflow: 'hidden' },
  goalText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.onPastel, paddingBottom: 60 },
  goalArt: { position: 'absolute', right: 8, bottom: 6 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  switch: { width: 50, height: 30, borderRadius: 15, backgroundColor: colors.handle, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
});
