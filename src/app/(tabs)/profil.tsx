import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { GOALS, STUDENT, fmtHours, fmtNumber, fmtTime } from '@/lib/profile';
import { deleteAccountRemote } from '@/lib/sync';
import { signOut } from '@/lib/supabase';
import { useApp } from '@/store/app';
import { colors, domains, fonts, radius, space } from '@/theme';

export default function Profil() {
  const p = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const premium = useApp((s) => s.premium);
  const trialEndsAt = useApp((s) => s.trialEndsAt);
  const setHealthConsent = useApp((s) => s.setHealthConsent);
  const program = useApp((s) => s.program);
  const timetable = useApp((s) => s.timetable);
  const removeDocument = useApp((s) => s.removeDocument);
  const reset = useApp((s) => s.reset);
  const [armed, setArmed] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const rows: [string, string][] = [
    ['Prénom', p.prenom],
    ['Mail', p.email],
    ['Téléphone', p.tel || 'non renseigné'],
    ['Âge', p.age ? `${p.age} ans` : ''],
    ['Genre', p.genre ?? ''],
    ['Activité', p.activites.join(' et ') + (p.metier ? ` · ${p.metier}` : '')],
  ];
  if (p.activites.includes(STUDENT)) rows.push(['École', `${p.ecole}${p.niveauEtudes ? ' · ' + p.niveauEtudes : ''}`]);
  if (p.goals.includes('salle')) rows.push(['Salle', p.salle.nom]);

  const del = async () => {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 4000);
      return;
    }
    const r = await deleteAccountRemote();
    if (!r.ok) {
      setMsg("La suppression n'a pas abouti. Réessaie dans un instant.");
      return;
    }
    track('account_deleted');
    reset();
    router.replace('/onboarding');
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body}>
        <Txt v="title" style={{ marginTop: space.md }}>Profil</Txt>

        <Pressable onPress={() => !premium && router.push('/paywall')} style={[st.premium, premium && { backgroundColor: colors.card }]}>
          <Txt v="h3" style={{ color: premium ? colors.ink : colors.white }}>{premium ? 'Liberate Premium' : 'Passer à Premium'}</Txt>
          <Txt v="small" style={{ color: premium ? colors.muted : 'rgba(255,255,255,0.85)' }}>
            {premium
              ? trialEndsAt
                ? `Essai gratuit jusqu'au ${new Date(trialEndsAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
                : 'Abonnement actif'
              : 'Scan photo, coach illimité, programmes complets'}
          </Txt>
        </Pressable>

        <Txt v="h2" style={st.h}>Toi</Txt>
        <Card style={{ paddingVertical: 4 }}>
          {rows.map(([k, v], i) => (
            <View key={k} style={[st.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
              <Txt v="small">{k}</Txt>
              <Txt v="label" style={st.val}>{v}</Txt>
            </View>
          ))}
        </Card>

        <Txt v="h2" style={st.h}>Objectifs et plan</Txt>
        <View style={st.goals}>
          {p.goals.map((g) => {
            const def = GOALS.find((x) => x.id === g)!;
            const c = domains[def.domain].color;
            return (
              <View key={g} style={[st.goal, { borderColor: c, backgroundColor: c + '1F' }]}>
                <Txt v="label">{def.label}</Txt>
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
        <Button label="Modifier mes réponses" kind="ink" onPress={() => router.push('/edit-profile')} style={{ marginTop: space.lg }} />

        <Txt v="h2" style={st.h}>Mes documents</Txt>
        <Card style={{ paddingVertical: 4 }}>
          {[
            ['Programme de muscu', program ? `${program.title} · ${program.sessions.length} séances` : null, 'programme'] as const,
            ['Emploi du temps', timetable ? `${timetable.blocks.length} créneaux` : null, 'emploi-du-temps'] as const,
          ].map(([label, value, kind], i) => (
            <View key={kind} style={[st.row, i === 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Txt v="label">{label}</Txt>
                <Txt v="small">{value ?? 'Pas encore importé'}</Txt>
              </View>
              {value ? (
                <Button kind="link" label="Retirer" onPress={() => removeDocument(kind)} />
              ) : (
                <Button kind="link" label="Importer" onPress={() => router.push({ pathname: '/coach', params: { import: '1' } })} />
              )}
            </View>
          ))}
        </Card>

        <Txt v="h2" style={st.h}>Confidentialité</Txt>
        <Card>
          <View style={st.toggleRow}>
            <View style={{ flex: 1 }}>
              <Txt v="label">Données santé</Txt>
              <Txt v="small">Poids, sommeil, humeur et alimentation. Sans accord, elles restent sur ton téléphone.</Txt>
            </View>
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: p.consent.sante }} onPress={() => setHealthConsent(!p.consent.sante)} style={[st.switch, p.consent.sante && { backgroundColor: colors.brand }]}>
              <View style={[st.knob, p.consent.sante && { transform: [{ translateX: 20 }] }]} />
            </Pressable>
          </View>
        </Card>

        <Button kind="link" label="Se déconnecter" onPress={async () => { await signOut(); reset(); router.replace('/onboarding'); }} style={{ marginTop: space.lg }} />
        <Button kind="link" label={armed ? 'Appuie encore pour tout supprimer' : 'Supprimer mon compte et mes données'} onPress={del} />
        {msg ? <Txt v="small" style={{ color: colors.danger, textAlign: 'center' }}>{msg}</Txt> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  premium: { marginTop: space.lg, backgroundColor: colors.brand, borderRadius: radius.xl, padding: space.lg },
  h: { marginTop: space.xxl, marginBottom: space.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  val: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semibold },
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goal: { borderWidth: 2, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  switch: { width: 50, height: 30, borderRadius: 15, backgroundColor: '#D5D5DD', padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
});
