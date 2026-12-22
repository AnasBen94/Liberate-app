import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Appear } from '@/components/motion';
import { FOCUS_LABEL, FocusSheet, currentFocusStatus } from '@/features/focus/FocusMode';
import { Row, Section, Switch } from '@/components/settings';
import { Txt } from '@/components/ui';
import { fmtMinute } from '@/features/notifications/format';
import { track } from '@/lib/analytics';
import { tap } from '@/lib/device';
import { PRIVACY_URL } from '@/lib/legal';
import { paywallEnabled } from '@/lib/purchases';
import { signOut } from '@/lib/supabase';
import { deleteAccountRemote } from '@/lib/sync';
import { socialEnabled } from '@/lib/social';
import { isMinorProfile, socialPrefs, useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { applyTheme, themeChoice, type ThemeChoice } from '@/theme/mode';
import { tr, currentLang } from '@/i18n/tr';



const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: 'auto', label: tr('Auto') },
  { id: 'light', label: tr('Clair') },
  { id: 'dark', label: tr('Sombre') },
];

/** Réglages : rappels, vibrations, confidentialité, abonnement et compte. */
export default function Reglages() {
  const settings = useApp((s) => s.settings);
  const updateSettings = useApp((s) => s.updateSettings);
  const p = useApp((s) => s.profile);
  const premium = useApp((s) => s.premium);
  const social = socialPrefs(settings, isMinorProfile(p));
  const setHealthConsent = useApp((s) => s.setHealthConsent);
  const reset = useApp((s) => s.reset);
  const [theme, setTheme] = useState(themeChoice);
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

  const del = async () => {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 4000);
      return;
    }
    const r = await deleteAccountRemote();
    if (!r.ok) {
      setMsg(tr('La suppression n\'a pas abouti. Réessaie dans un instant.'));
      return;
    }
    track('account_deleted');
    reset();
    router.replace('/intro');
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => router.back()} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Txt v="h2">{tr('Réglages')}</Txt>
        <View style={{ width: 48 }} />
      </View>
      <ScrollView contentContainerStyle={st.body}>
        <Appear index={0}>
          <Section title={tr('Connexions')}>
            <Row icon="link" label={tr('Agenda, Santé, Ne pas déranger')} sub={tr('Ce que Liberate peut faire avec ton téléphone.')} onPress={() => router.push('/connexions')} last />
          </Section>
        </Appear>

        <Appear index={0}>
          <Section title={tr('Rappels')}>
            <Row
              icon={settings.reminder ? 'bell' : 'bellOff'}
              label={tr('Rappels')}
              sub={settings.reminder ? tr('Activés · ton moment : {0}{1}', fmtMinute(settings.reminderAt, currentLang()), settings.calmMode ? tr(' · mode calme') : '') : tr('Désactivés')}
              onPress={() => router.push('/rappels')}
              last
            />
          </Section>
        </Appear>

        <Appear index={1}>
          <Section title={tr('Apparence')}>
            <View style={st.themes} accessibilityRole="radiogroup">
              {THEMES.map((o) => {
                const on = theme === o.id;
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      if (on) return;
                      tap();
                      setTheme(o.id);
                      void applyTheme(o.id);
                    }}
                    style={[st.theme, on && st.themeOn]}
                  >
                    <Txt v="label" style={[{ fontFamily: fonts.semibold }, on && { color: colors.onBrand }]}>{o.label}</Txt>
                  </Pressable>
                );
              })}
            </View>
            <Txt v="small" style={{ paddingBottom: 14 }}>{tr('Auto suit le réglage de ton téléphone.')}</Txt>
          </Section>
        </Appear>

        <Appear index={1}>
          <Section title={tr('Expérience')}>
            <Row icon="spark" label={tr('Vibrations')} sub={tr('Petits retours tactiles quand tu valides ou touches un bouton.')} right={<Switch on={settings.haptics} onPress={() => updateSettings({ haptics: !settings.haptics })} label={tr('Vibrations')} />} />
            <Row icon="compass" label={tr('Revoir la visite guidée')} sub={tr('Tout ce que fait l\'appli, écran par écran.')} onPress={() => router.push('/guide')} last />
          </Section>
        </Appear>

        <Appear index={1}>
          <Section title={tr('Amis et séries')}>
            <Row
              icon="flame"
              label={tr('Afficher ma série')}
              sub={tr('Flamme, paliers et alerte du soir. Coupe-la si elle te met la pression : tes quêtes et ton XP restent.')}
              right={<Switch on={settings.showStreaks} onPress={() => updateSettings({ showStreaks: !settings.showStreaks })} label={tr('Afficher ma série')} />}
              last={!socialEnabled}
            />
            {socialEnabled ? (
              <>
                <Row
                  icon="camera"
                  label={tr('Stories')}
                  sub={tr('Voir et publier des stories de 24 h avec tes amis.')}
                  right={<Switch on={social.stories} onPress={() => updateSettings({ stories: !social.stories })} label={tr('Stories')} />}
                />
                <Row
                  icon="check"
                  label={tr('Confirmations de lecture')}
                  sub={tr('« Lu » sous les messages. Si tu le coupes, tu ne vois plus non plus celui des autres.')}
                  right={<Switch on={social.readReceipts} onPress={() => updateSettings({ readReceipts: !social.readReceipts })} label={tr('Confirmations de lecture')} />}
                  last
                />
              </>
            ) : null}
          </Section>
        </Appear>

        <Appear index={2}>
          <Section title={tr('Mode focus')}>
            <Row icon="moon" label={tr('Ne pas déranger pendant l\'effort')} sub={tr('Séances guidées et minuteurs : ton téléphone reste silencieux, puis tout revient à la fin.')} right={<Switch on={settings.autoFocus} onPress={() => updateSettings({ autoFocus: !settings.autoFocus })} label={tr('Ne pas déranger pendant l\'effort')} />} />
            <Row icon="settings" label={FOCUS_LABEL[focusState][0]} sub={FOCUS_LABEL[focusState][1]} onPress={() => setFocusSheet(true)} last />
          </Section>
        </Appear>
        <FocusSheet visible={focusSheet} onClose={() => { setFocusSheet(false); setTick((t) => t + 1); }} />

        <Appear index={3}>
          <Section title={tr('Confidentialité')}>
            <Row icon="heart" label={tr('Données santé')} sub={tr('Poids, sommeil, humeur et repas. Sans ton accord, elles restent sur ton téléphone.')} right={<Switch on={p.consent.sante} onPress={() => setHealthConsent(!p.consent.sante)} label={tr('Données santé')} />} />
            <Row icon="lock" label={tr('Politique de confidentialité')} sub={tr('Ce que Liberate garde, où, et comment tout supprimer.')} onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})} last />
          </Section>
        </Appear>

        <Appear index={4}>
          <Section title={tr('Compte')}>
            <Row icon="profile" label={tr('Modifier mes réponses')} onPress={() => router.push('/edit-profile')} />
            {paywallEnabled ? (
              <Row icon="trophy" label={premium ? tr('Liberate Premium') : tr('Passer à Premium')} sub={premium ? tr('Abonnement actif') : tr('Scan photo, coach illimité, programmes complets')} onPress={() => router.push('/paywall')} />
            ) : null}
            <Row icon="close" label={tr('Se déconnecter')} onPress={async () => { await signOut(); reset(); router.replace('/intro'); }} last />
          </Section>
        </Appear>

        <Pressable accessibilityRole="button" onPress={del} style={st.danger}>
          <Txt v="label" style={{ color: colors.danger, fontFamily: fonts.semibold }}>{armed ? tr('Appuie encore pour tout supprimer') : tr('Supprimer mon compte et mes données')}</Txt>
        </Pressable>
        {msg ? <Txt v="small" style={{ color: colors.danger, textAlign: 'center', marginTop: 8 }}>{msg}</Txt> : null}
        <Txt v="caption" style={{ textAlign: 'center', marginTop: space.xl }}>{tr('Liberate · version 1.0')}</Txt>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.lg, paddingBottom: 60 },
  themes: { flexDirection: 'row', gap: 6, marginTop: 14, marginBottom: 10, padding: 4, borderRadius: 999, backgroundColor: colors.field },
  theme: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  themeOn: { backgroundColor: colors.dark },
  hours: { flexDirection: 'row', gap: 8, paddingBottom: 14 },
  hour: { flex: 1, minHeight: 40, borderRadius: 999, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  hourOn: { backgroundColor: colors.dark },
  danger: { marginTop: space.xl, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: colors.dangerSoft },
});
