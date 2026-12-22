import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Appear } from '@/components/motion';
import { Row, Section, Switch } from '@/components/settings';
import { Txt } from '@/components/ui';
import { FOCUS_LABEL, FocusSheet, currentFocusStatus } from '@/features/focus/FocusMode';
import { accessHint, useDeviceAccess } from '@/features/integrations/useDeviceAccess';
import { requestCalendar } from '@/lib/integrations/calendar';
import { HEALTH_NAME, openHealthApp, requestHealth, type HealthScopes } from '@/lib/integrations/health';
import { fmtMinute } from '@/features/notifications/format';
import { disableReminders, enableReminders } from '@/features/notifications/scheduler';
import { useApp, type Integrations } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr, currentLang } from '@/i18n/tr';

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
    else setMsg({ where: 'agenda', text: accessHint(a) ?? tr('Autorise l’accès à ton agenda pour activer ce lien.') });
  };

  const toggleHealth = async (key: HealthKey) => {
    setMsg(null);
    if (integ[key]) return update({ [key]: false });
    if (health !== 'ready') {
      setMsg({ where: 'sante', text: accessHint(health) ?? tr('Pas disponible sur ce téléphone.') });
      return;
    }
    setPending(key);
    const ok = await requestHealth({ sleep: false, steps: false, workouts: false, [SCOPE[key]]: true });
    setPending(null);
    if (ok) update({ [key]: true });
    else setMsg({ where: 'sante', text: tr('Accès refusé. Tu peux l’autoriser dans {0}.', HEALTH_NAME) });
  };

  const toggleReminder = async () => {
    setMsg(null);
    if (settings.reminder) return disableReminders();
    setPending('reminder');
    const ok = await enableReminders('settings');
    setPending(null);
    if (!ok) setMsg({ where: 'rappels', text: tr('Les notifications sont bloquées. Autorise-les dans les réglages du téléphone.') });
  };

  const calOn = integ.calendarRead || integ.calendarWrite;
  const healthOn = integ.healthSleep || integ.healthSteps || integ.healthWorkouts;
  const count = [calOn, healthOn, settings.autoFocus, settings.reminder].filter(Boolean).length;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => router.back()} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Txt v="h2">{tr('Connexions')}</Txt>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        <Appear index={0}>
          <View style={[st.hero, glassHost]}>
            <GlassBg radius={28} tone="brand" />
            <View style={st.heroIcon}>
              <Glyph name="link" size={26} color={colors.white} />
            </View>
            <Txt v="h3" style={{ color: colors.white, marginTop: space.sm }}>{tr('{0} lien{1} actif{2} sur 4', count, count > 1 ? 's' : '', count > 1 ? 's' : '')}</Txt>
            <Txt v="small" style={{ color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: 2 }}>{tr('Relie Liberate à ton téléphone : moins de saisie, des séances au bon moment. Rien ne s’active sans toi.')}</Txt>
          </View>
        </Appear>

        <Appear index={1}>
          <Section title={tr('Agenda')}>
            <Row
              icon="calendar"
              label={tr('Trouver mes créneaux libres')}
              sub={tr('Liberate lit tes rendez-vous pour placer tes séances. Ils restent sur ton téléphone.')}
              right={<Switch on={integ.calendarRead} busy={pending === 'calendarRead'} onPress={() => toggleCalendar('calendarRead')} label={tr('Trouver mes créneaux libres')} />}
            />
            <Row
              icon="calendarAdd"
              label={tr('Ajouter mes sorties')}
              sub={tr('Chaque « J’y vais » arrive dans un calendrier « Liberate », avec un rappel une heure avant.')}
              right={<Switch on={integ.calendarWrite} busy={pending === 'calendarWrite'} onPress={() => toggleCalendar('calendarWrite')} label={tr('Ajouter mes sorties')} />}
            />
            <Row icon="dumbbell" label={tr('Planifier mes séances')} sub={tr('Créneaux proposés, ajoutés en un geste.')} onPress={() => router.push('/programme')} last />
          </Section>
          {msg?.where === 'agenda' ? <Note text={msg.text} action={cal === 'denied' ? [tr('Ouvrir les réglages'), () => Linking.openSettings()] : undefined} /> : null}
        </Appear>

        <Appear index={2}>
          <Section title={HEALTH_TITLE}>
            <Row
              icon="moon"
              label={tr('Sommeil')}
              sub={tr('Ta nuit se remplit toute seule dans le journal. Tu valides d’un geste.')}
              right={<Switch on={integ.healthSleep} busy={pending === 'healthSleep'} onPress={() => toggleHealth('healthSleep')} label={tr('Importer mon sommeil')} />}
            />
            <Row
              icon="steps"
              label={tr('Pas')}
              sub={tr('Un suivi « Pas » apparaît dans le journal, mis à jour à chaque ouverture.')}
              right={<Switch on={integ.healthSteps} busy={pending === 'healthSteps'} onPress={() => toggleHealth('healthSteps')} label={tr('Importer mes pas')} />}
            />
            <Row
              icon="activity"
              label={tr('Séances')}
              sub={tr('Tes séances guidées s’enregistrent dans {0}.', WORKOUTS_IN)}
              right={<Switch on={integ.healthWorkouts} busy={pending === 'healthWorkouts'} onPress={() => toggleHealth('healthWorkouts')} label={tr('Enregistrer mes séances')} />}
              last={health !== 'ready'}
            />
            {health === 'ready' ? <Row icon="settings" label={tr('Gérer les accès dans {0}', HEALTH_NAME)} onPress={openHealthApp} last /> : null}
          </Section>
          {msg?.where === 'sante' ? (
            <Note text={msg.text} action={health === 'needs-app' ? [tr('Ouvrir le Play Store'), () => Linking.openURL('market://details?id=com.google.android.apps.healthdata')] : undefined} />
          ) : null}
          <Txt v="caption" style={st.privacy}>{tr('Sommeil et pas restent sur ton téléphone : Liberate ne les envoie jamais à son serveur.')}</Txt>
        </Appear>

        <Appear index={3}>
          <Section title={tr('Ne pas déranger')}>
            <Row
              icon="moon"
              label={tr('Pendant les séances et minuteurs')}
              sub={tr('Ton téléphone reste silencieux, puis tout revient à la fin.')}
              right={<Switch on={settings.autoFocus} onPress={() => updateSettings({ autoFocus: !settings.autoFocus })} label={tr('Ne pas déranger pendant l’effort')} />}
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
          <Section title={tr('Notifications')}>
            <Row
              icon="bell"
              label={tr('Rappel quotidien')}
              sub={tr('Ton moment : {0}. Jamais pendant tes heures de silence.', fmtMinute(settings.reminderAt, currentLang()))}
              right={<Switch on={settings.reminder} busy={pending === 'reminder'} onPress={toggleReminder} label={tr('Rappel quotidien')} />}
            />
            <Row icon="settings" label={tr('Heure, silence, pause')} onPress={() => router.push('/rappels')} last />
          </Section>
          {msg?.where === 'rappels' ? <Note text={msg.text} action={[tr('Ouvrir les réglages'), () => Linking.openSettings()]} /> : null}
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
          <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold, marginTop: 6 }}>{action[0]}</Txt>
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
