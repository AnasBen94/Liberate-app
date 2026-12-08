import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Aurora } from '@/components/aurora';
import { Appear } from '@/components/motion';
import { FOCUS_LABEL, FocusSheet, currentFocusStatus } from '@/features/focus/FocusMode';
import { Row, Section, Switch } from '@/components/settings';
import { Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { askNotifications, cancelReminders, scheduleDailyReminder, tap } from '@/lib/device';
import { signOut } from '@/lib/supabase';
import { deleteAccountRemote } from '@/lib/sync';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

const HOURS = [8, 12, 19, 21];


/** Réglages : rappels, vibrations, confidentialité, abonnement et compte. */
export default function Reglages() {
  const settings = useApp((s) => s.settings);
  const updateSettings = useApp((s) => s.updateSettings);
  const p = useApp((s) => s.profile);
  const premium = useApp((s) => s.premium);
  const setHealthConsent = useApp((s) => s.setHealthConsent);
  const reset = useApp((s) => s.reset);
  const [armed, setArmed] = useState(false);
  const [focusSheet, setFocusSheet] = useState(false);
  // Recalcule l'état d'accès « Ne pas déranger » au retour des réglages du téléphone.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st2) => st2 === 'active' && setTick((t) => t + 1));
    return () => sub.remove();
  }, []);
  void tick; // relu à chaque retour dans l'appli
  const focusState = currentFocusStatus(settings.iosFocusSetup);
  const [msg, setMsg] = useState<string | null>(null);

  const toggleReminder = async () => {
    if (settings.reminder) {
      await cancelReminders();
      updateSettings({ reminder: false });
      return;
    }
    const ok = (await askNotifications()) && (await scheduleDailyReminder(settings.reminderHour, p.prenom));
    updateSettings({ reminder: ok });
    if (!ok) setMsg("Les notifications sont bloquées. Autorise-les dans les réglages de ton téléphone, puis réessaie.");
  };
  const setHour = async (h: number) => {
    tap();
    updateSettings({ reminderHour: h });
    if (settings.reminder) await scheduleDailyReminder(h, p.prenom);
  };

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
    router.replace('/intro');
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <Aurora />
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={() => router.back()} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Txt v="h2">Réglages</Txt>
        <View style={{ width: 48 }} />
      </View>
      <ScrollView contentContainerStyle={st.body}>
        <Appear index={0}>
          <Section title="Connexions">
            <Row icon="link" label="Agenda, Santé, Ne pas déranger" sub="Ce que Liberate peut faire avec ton téléphone." onPress={() => router.push('/connexions')} last />
          </Section>
        </Appear>

        <Appear index={0}>
          <Section title="Rappels">
            <Row icon="bell" label="Rappel quotidien" sub="Un seul message par jour, à l'heure choisie." right={<Switch on={settings.reminder} onPress={toggleReminder} label="Rappel quotidien" />} />
            <View style={st.hours}>
              {HOURS.map((h) => {
                const on = settings.reminderHour === h;
                return (
                  <Pressable key={h} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setHour(h)} style={[st.hour, on && st.hourOn]}>
                    <Txt v="label" style={[{ fontFamily: fonts.semibold }, on && { color: colors.white }]}>{h} h</Txt>
                  </Pressable>
                );
              })}
            </View>
          </Section>
        </Appear>

        <Appear index={1}>
          <Section title="Expérience">
            <Row icon="spark" label="Vibrations" sub="Petits retours tactiles quand tu valides ou touches un bouton." right={<Switch on={settings.haptics} onPress={() => updateSettings({ haptics: !settings.haptics })} label="Vibrations" />} last />
          </Section>
        </Appear>

        <Appear index={2}>
          <Section title="Mode focus">
            <Row icon="moon" label="Ne pas déranger pendant l'effort" sub="Séances guidées et minuteurs : ton téléphone reste silencieux, puis tout revient à la fin." right={<Switch on={settings.autoFocus} onPress={() => updateSettings({ autoFocus: !settings.autoFocus })} label="Ne pas déranger pendant l'effort" />} />
            <Row icon="settings" label={FOCUS_LABEL[focusState][0]} sub={FOCUS_LABEL[focusState][1]} onPress={() => setFocusSheet(true)} last />
          </Section>
        </Appear>
        <FocusSheet visible={focusSheet} onClose={() => { setFocusSheet(false); setTick((t) => t + 1); }} />

        <Appear index={3}>
          <Section title="Confidentialité">
            <Row icon="heart" label="Données santé" sub="Poids, sommeil, humeur et repas. Sans ton accord, elles restent sur ton téléphone." right={<Switch on={p.consent.sante} onPress={() => setHealthConsent(!p.consent.sante)} label="Données santé" />} last />
          </Section>
        </Appear>

        <Appear index={4}>
          <Section title="Compte">
            <Row icon="profile" label="Modifier mes réponses" onPress={() => router.push('/edit-profile')} />
            <Row icon="trophy" label={premium ? 'Liberate Premium' : 'Passer à Premium'} sub={premium ? 'Abonnement actif' : 'Scan photo, coach illimité, programmes complets'} onPress={() => router.push('/paywall')} />
            <Row icon="close" label="Se déconnecter" onPress={async () => { await signOut(); reset(); router.replace('/intro'); }} last />
          </Section>
        </Appear>

        <Pressable accessibilityRole="button" onPress={del} style={st.danger}>
          <Txt v="label" style={{ color: colors.danger, fontFamily: fonts.semibold }}>{armed ? 'Appuie encore pour tout supprimer' : 'Supprimer mon compte et mes données'}</Txt>
        </Pressable>
        {msg ? <Txt v="small" style={{ color: colors.danger, textAlign: 'center', marginTop: 8 }}>{msg}</Txt> : null}
        <Txt v="caption" style={{ textAlign: 'center', marginTop: space.xl }}>Liberate · version 1.0</Txt>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.lg, paddingBottom: 60 },
  hours: { flexDirection: 'row', gap: 8, paddingBottom: 14 },
  hour: { flex: 1, minHeight: 40, borderRadius: 999, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  hourOn: { backgroundColor: colors.dark },
  danger: { marginTop: space.xl, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: '#FDECEC' },
});
