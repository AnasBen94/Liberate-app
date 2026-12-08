import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aurora } from '@/components/aurora';
import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Appear } from '@/components/motion';
import { Row, Section, Switch } from '@/components/settings';
import { Txt } from '@/components/ui';
import { FOCUS_LABEL, FocusSheet, currentFocusStatus } from '@/features/focus/FocusMode';
import { accessHint, useDeviceAccess } from '@/features/integrations/useDeviceAccess';
import { askNotifications, cancelReminders, scheduleDailyReminder } from '@/lib/device';
import { requestCalendar } from '@/lib/integrations/calendar';
import { HEALTH_NAME, openHealthApp, requestHealth, type HealthScopes } from '@/lib/integrations/health';
import { useApp, type Integrations } from '@/store/app';
import { colors, fonts, space } from '@/theme';

type CalKey = 'calendarRead' | 'calendarWrite';
type HealthKey = 'healthSleep' | 'healthSteps' | 'healthWorkouts';
const SCOPE: Record<HealthKey, keyof HealthScopes> = { healthSleep: 'sleep', healthSteps: 'steps', healthWorkouts: 'workouts' };
const HEALTH_TITLE = Platform.select({ ios: 'Santé et Forme', default: HEALTH_NAME });
const WORKOUTS_IN = Platform.select({ ios: 'Forme et Santé', android: 'Health Connect', default: 'Santé (iPhone) ou Health Connect (Android)' });

/**
 * Connexions : ce que Liberate peut faire avec le téléphone.
 * Agenda (créneaux libres, séances et sorties), Santé / Health Connect (sommeil, pas, séances),
 * Ne pas déranger et rappels. Tout est coupé par défaut et se règle ici.
 */
export default function Connexions() {
  const integ = useApp((s) => s.integrations);
  const update = useApp((s) => s.updateIntegrations);
  const settings = useApp((s) => s.settings);
  const updateSettings = useApp((s) => s.updateSettings);
  const prenom = useApp((s) => s.profile.prenom);
  const { cal, health, refresh } = useDeviceAccess();
  const [pending, setPending] = useState<keyof Integrations | 'reminder' | null>(null);
  const [msg, setMsg] = useState<{ where: 'agenda' | 'sante' | 'rappels'; text: string } | null>(null);
  const [focusSheet, setFocusSheet] = useState(false);
  const focusState = currentFocusStatus(settings.iosFocusSetup);

  const toggleCalendar = async (key: CalKey) => {
    setMsg(null);
    if (integ[key]) return update({ [key]: false });
    setPending(key);
    const a = cal === 'granted' ? cal : await requestCalendar();
    setPending(null);
    refresh();
    if (a === 'granted') update({ [key]: true });
    else setMsg({ where: 'agenda', text: accessHint(a) ?? 'Autorise l’accès à ton agenda pour activer ce lien.' });
  };

  const toggleHealth = async (key: HealthKey) => {
    setMsg(null);
    if (integ[key]) return update({ [key]: false });
    if (health !== 'ready') {
      setMsg({ where: 'sante', text: accessHint(health) ?? 'Pas disponible sur ce téléphone.' });
      return;
    }
    setPending(key);
    const ok = await requestHealth({ sleep: false, steps: false, workouts: false, [SCOPE[key]]: true });
    setPending(null);
    if (ok) update({ [key]: true });
    else setMsg({ where: 'sante', text: `Accès refusé. Tu peux l’autoriser dans ${HEALTH_NAME}.` });
  };

  const toggleReminder = async () => {
    setMsg(null);
    if (settings.reminder) {
      await cancelReminders();
      return updateSettings({ reminder: false });
    }
    setPending('reminder');
    const ok = (await askNotifications()) && (await scheduleDailyReminder(settings.reminderHour, prenom));
    setPending(null);
    updateSettings({ reminder: ok });
    if (!ok) setMsg({ where: 'rappels', text: 'Les notifications sont bloquées. Autorise-les dans les réglages du téléphone.' });
  };

  const calOn = integ.calendarRead || integ.calendarWrite;
  const healthOn = integ.healthSleep || integ.healthSteps || integ.healthWorkouts;
  const count = [calOn, healthOn, settings.autoFocus, settings.reminder].filter(Boolean).length;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <Aurora />
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={() => router.back()} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Txt v="h2">Connexions</Txt>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        <Appear index={0}>
          <View style={[st.hero, glassHost]}>
            <GlassBg radius={28} tone="brand" />
            <View style={st.heroIcon}>
              <Glyph name="link" size={26} color={colors.white} />
            </View>
            <Txt v="h3" style={{ color: colors.white, marginTop: space.sm }}>{count} lien{count > 1 ? 's' : ''} actif{count > 1 ? 's' : ''} sur 4</Txt>
            <Txt v="small" style={{ color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: 2 }}>
              Relie Liberate à ton téléphone : moins de saisie, des séances au bon moment. Rien ne s’active sans toi.
            </Txt>
          </View>
        </Appear>

        <Appear index={1}>
          <Section title="Agenda">
            <Row
              icon="calendar"
              label="Trouver mes créneaux libres"
              sub="Liberate lit tes rendez-vous pour placer tes séances. Ils restent sur ton téléphone."
              right={<Switch on={integ.calendarRead} busy={pending === 'calendarRead'} onPress={() => toggleCalendar('calendarRead')} label="Trouver mes créneaux libres" />}
            />
            <Row
              icon="calendarAdd"
              label="Ajouter mes sorties"
              sub="Chaque « J’y vais » arrive dans un calendrier « Liberate », avec un rappel une heure avant."
              right={<Switch on={integ.calendarWrite} busy={pending === 'calendarWrite'} onPress={() => toggleCalendar('calendarWrite')} label="Ajouter mes sorties" />}
            />
            <Row icon="dumbbell" label="Planifier mes séances" sub="Créneaux proposés, ajoutés en un geste." onPress={() => router.push('/programme')} last />
          </Section>
          {msg?.where === 'agenda' ? <Note text={msg.text} action={cal === 'denied' ? ['Ouvrir les réglages', () => Linking.openSettings()] : undefined} /> : null}
        </Appear>

        <Appear index={2}>
          <Section title={HEALTH_TITLE}>
            <Row
              icon="moon"
              label="Sommeil"
              sub="Ta nuit se remplit toute seule dans le journal. Tu valides d’un geste."
              right={<Switch on={integ.healthSleep} busy={pending === 'healthSleep'} onPress={() => toggleHealth('healthSleep')} label="Importer mon sommeil" />}
            />
            <Row
              icon="steps"
              label="Pas"
              sub="Un suivi « Pas » apparaît dans le journal, mis à jour à chaque ouverture."
              right={<Switch on={integ.healthSteps} busy={pending === 'healthSteps'} onPress={() => toggleHealth('healthSteps')} label="Importer mes pas" />}
            />
            <Row
              icon="activity"
              label="Séances"
              sub={`Tes séances guidées s’enregistrent dans ${WORKOUTS_IN}.`}
              right={<Switch on={integ.healthWorkouts} busy={pending === 'healthWorkouts'} onPress={() => toggleHealth('healthWorkouts')} label="Enregistrer mes séances" />}
              last={health !== 'ready'}
            />
            {health === 'ready' ? <Row icon="settings" label={`Gérer les accès dans ${HEALTH_NAME}`} onPress={openHealthApp} last /> : null}
          </Section>
          {msg?.where === 'sante' ? (
            <Note text={msg.text} action={health === 'needs-app' ? ['Ouvrir le Play Store', () => Linking.openURL('market://details?id=com.google.android.apps.healthdata')] : undefined} />
          ) : null}
          <Txt v="caption" style={st.privacy}>Sommeil et pas restent sur ton téléphone : Liberate ne les envoie jamais à son serveur.</Txt>
        </Appear>

        <Appear index={3}>
          <Section title="Ne pas déranger">
            <Row
              icon="moon"
              label="Pendant les séances et minuteurs"
              sub="Ton téléphone reste silencieux, puis tout revient à la fin."
              right={<Switch on={settings.autoFocus} onPress={() => updateSettings({ autoFocus: !settings.autoFocus })} label="Ne pas déranger pendant l’effort" />}
            />
            <Row icon="settings" label={FOCUS_LABEL[focusState][0]} sub={FOCUS_LABEL[focusState][1]} onPress={() => setFocusSheet(true)} last />
          </Section>
        </Appear>
        <FocusSheet
          visible={focusSheet}
          onClose={() => {
            setFocusSheet(false);
            refresh();
          }}
        />

        <Appear index={4}>
          <Section title="Notifications">
            <Row
              icon="bell"
              label="Rappel quotidien"
              sub={`Un seul message par jour, à ${settings.reminderHour}\u00A0h.`}
              right={<Switch on={settings.reminder} busy={pending === 'reminder'} onPress={toggleReminder} label="Rappel quotidien" />}
            />
            <Row icon="settings" label="Changer l’heure" onPress={() => router.push('/reglages')} last />
          </Section>
          {msg?.where === 'rappels' ? <Note text={msg.text} action={['Ouvrir les réglages', () => Linking.openSettings()]} /> : null}
        </Appear>
      </ScrollView>
    </SafeAreaView>
  );
}

function Note({ text, action }: { text: string; action?: [string, () => void] }) {
  return (
    <View style={st.note}>
      <Txt v="small" style={{ color: colors.ink }}>{text}</Txt>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action[1]} hitSlop={8}>
          <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold, marginTop: 6 }}>{action[0]}</Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.lg, paddingBottom: 60 },
  hero: { alignItems: 'center', borderRadius: 28, padding: space.xl, marginTop: space.lg, backgroundColor: colors.brand },
  heroIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  note: { marginTop: space.sm, marginHorizontal: 6, padding: space.md, borderRadius: 18, backgroundColor: colors.brandSoft },
  privacy: { marginTop: space.sm, marginHorizontal: 6 },
});
