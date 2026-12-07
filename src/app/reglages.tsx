import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph, type GlyphName } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Aurora } from '@/components/aurora';
import { Appear } from '@/components/motion';
import { Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { askNotifications, cancelReminders, scheduleDailyReminder, tap } from '@/lib/device';
import { signOut } from '@/lib/supabase';
import { deleteAccountRemote } from '@/lib/sync';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { spring } from '@/theme/motion';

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
          <Section title="Confidentialité">
            <Row icon="heart" label="Données santé" sub="Poids, sommeil, humeur et repas. Sans ton accord, elles restent sur ton téléphone." right={<Switch on={p.consent.sante} onPress={() => setHealthConsent(!p.consent.sante)} label="Données santé" />} last />
          </Section>
        </Appear>

        <Appear index={3}>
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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <Txt v="caption" style={st.sectionTitle}>{title.toUpperCase()}</Txt>
      <View style={[st.card, glassHost]}>
        <GlassBg radius={24} />
        {children}
      </View>
    </View>
  );
}

function Row({ icon, label, sub, right, onPress, last }: { icon: GlyphName; label: string; sub?: string; right?: ReactNode; onPress?: () => void; last?: boolean }) {
  const body = (
    <>
      <View style={st.icon}><Glyph name={icon} size={18} color={colors.brand} /></View>
      <View style={{ flex: 1 }}>
        <Txt v="label" style={{ fontFamily: fonts.semibold }}>{label}</Txt>
        {sub ? <Txt v="small">{sub}</Txt> : null}
      </View>
      {right ?? (onPress ? <Glyph name="next" size={20} color={colors.muted} /> : null)}
    </>
  );
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={[st.row, last && { borderBottomWidth: 0 }]}>
        {body}
      </Pressable>
    );
  }
  return <View style={[st.row, last && { borderBottomWidth: 0 }]}>{body}</View>;
}

function Switch({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(on ? 20 : 0, spring) }] }));
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={() => { tap(); onPress(); }} style={[st.switch, on && { backgroundColor: colors.brand }]}>
      <Animated.View style={[st.knob, knob]} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.lg, paddingBottom: 60 },
  sectionTitle: { fontFamily: fonts.semibold, letterSpacing: 1, marginLeft: 6, marginBottom: 8 },
  card: { backgroundColor: colors.white, borderRadius: 24, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 56 },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  hours: { flexDirection: 'row', gap: 8, paddingBottom: 14 },
  hour: { flex: 1, minHeight: 40, borderRadius: 999, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  hourOn: { backgroundColor: colors.dark },
  switch: { width: 50, height: 30, borderRadius: 15, backgroundColor: '#D6D6DC', padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
  danger: { marginTop: space.xl, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: '#FDECEC' },
});
