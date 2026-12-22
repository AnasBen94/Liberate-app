import { useEffect, useState } from 'react';
import { AppState, Linking, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { focusSupported, hasFocusAccess, openFocusAccess, startDnd, stopDnd } from '../../../modules/liberate-focus';
import { Glyph } from '@/components/brand';
import { Glass } from '@/components/glass';
import { Button, Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr } from '@/i18n/tr';

/**
 * - on : « Ne pas déranger » activé par Liberate (Android).
 * - needs-access : Android, la personne doit autoriser Liberate une fois.
 * - ios-setup / ios-ready : iPhone, on s'appuie sur l'activation automatique d'une Concentration.
 * - unavailable : web, ou appli sans le module natif (Expo Go).
 * - off : mode focus coupé dans les réglages, ou rien en cours.
 */
export type FocusStatus = 'on' | 'needs-access' | 'ios-setup' | 'ios-ready' | 'unavailable' | 'off';

export function currentFocusStatus(iosSetup: boolean): Exclude<FocusStatus, 'on' | 'off'> | 'ready' {
  if (Platform.OS === 'ios') return iosSetup ? 'ios-ready' : 'ios-setup';
  if (Platform.OS !== 'android' || !focusSupported) return 'unavailable';
  return hasFocusAccess() ? 'ready' : 'needs-access';
}

/** Active « Ne pas déranger » tant que `active` est vrai (séance, minuteur), puis le coupe. */
export function useFocusMode(active: boolean) {
  const auto = useApp((s) => s.settings.autoFocus);
  const iosSetup = useApp((s) => s.settings.iosFocusSetup);
  // Change à chaque retour dans l'appli (après avoir donné l'autorisation dans les réglages Android).
  const [tick, setTick] = useState(0);
  const want = active && auto;
  const base = currentFocusStatus(iosSetup);
  const status: FocusStatus = !want ? 'off' : base === 'ready' ? 'on' : base;

  useEffect(() => {
    if (!want || base !== 'ready') return;
    if (startDnd()) track('focus_mode', { on: true });
    // À la fin (écran quitté, séance finie) : on rend la main, seulement si c'est Liberate qui l'avait allumé.
    return () => void stopDnd();
  }, [want, base, tick]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setTick((t) => t + 1));
    return () => sub.remove();
  }, []);

  return { status, retry: () => setTick((t) => t + 1) };
}

/** Pastille d'état en haut d'une séance ou d'un minuteur. Un appui explique et règle. */
export function FocusPill({ status, onPress, dark }: { status: FocusStatus; onPress: () => void; dark?: boolean }) {
  if (status === 'off') return null;
  const on = status === 'on' || status === 'ios-ready';
  const label = status === 'on' ? tr('Ne pas déranger') : status === 'ios-ready' ? tr('Mode focus') : tr('Activer le mode focus');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={tr('{0}, réglages du mode focus', label)} onPress={onPress} hitSlop={6}>
      <Glass tone={on ? 'brand' : dark ? 'dark' : 'light'} style={st.pill}>
        <Glyph name="moon" size={14} color={on ? colors.onBrand : dark ? colors.white : colors.accent} filled={on} />
        <Txt v="caption" style={{ color: on ? colors.onBrand : dark ? colors.white : colors.ink, fontFamily: fonts.semibold }}>{label}</Txt>
      </Glass>
    </Pressable>
  );
}

/** Explication et réglage du mode focus, adaptés à la plateforme. */
export function FocusSheet({ visible, onClose, onRetry }: { visible: boolean; onClose: () => void; onRetry?: () => void }) {
  const insets = useSafeAreaInsets();
  const updateSettings = useApp((s) => s.updateSettings);
  const iosSetup = useApp((s) => s.settings.iosFocusSetup);
  const status = currentFocusStatus(iosSetup);

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr('Fermer')} />
      <View style={[st.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={st.handle} />
        <View style={st.icon}>
          <Glyph name="moon" size={28} color={colors.onBrand} filled />
        </View>
        {Platform.OS === 'ios' ? (
          <>
            <Txt v="h2" style={st.center}>{tr('Mode focus sur iPhone')}</Txt>
            <Txt v="body" style={[st.center, st.muted]}>{tr('Apple ne laisse aucune appli activer « Ne pas déranger » elle-même. Mais ton iPhone peut le faire tout seul, dès que tu ouvres Liberate :')}</Txt>
            {['Ouvre Réglages, puis Concentration.', 'Choisis « Ne pas déranger », ou crée une Concentration « Sport ».', 'Touche « Ajouter une programmation », puis « App », et choisis Liberate.'].map((t, i) => (
              <View key={t} style={st.step}>
                <View style={st.num}>
                  <Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold }}>{i + 1}</Txt>
                </View>
                <Txt v="body" style={{ flex: 1, fontSize: 15 }}>{t}</Txt>
              </View>
            ))}
            <Txt v="small" style={[st.center, { marginTop: space.md }]}>{tr('« Ne pas déranger » s’allumera quand tu ouvres Liberate et s’éteindra quand tu la quittes.')}</Txt>
            <Button label={iosSetup ? tr('C’est réglé') : tr('C’est fait')} onPress={() => { updateSettings({ iosFocusSetup: true }); onRetry?.(); onClose(); }} style={{ marginTop: space.lg }} />
            <Button kind="link" label={tr('Ouvrir les Réglages')} onPress={() => Linking.openSettings()} />
          </>
        ) : status === 'unavailable' ? (
          <>
            <Txt v="h2" style={st.center}>{tr('Mode focus')}</Txt>
            <Txt v="body" style={[st.center, st.muted]}>{tr('Il fonctionne dans l’appli mobile. Sur Android, Liberate active « Ne pas déranger » pendant tes séances et tes minuteurs, puis le coupe à la fin. Sur iPhone, il s’appuie sur une Concentration.')}</Txt>
            <Button label={tr('Compris')} onPress={onClose} style={{ marginTop: space.lg }} />
          </>
        ) : (
          <>
            <Txt v="h2" style={st.center}>{tr('« Ne pas déranger » automatique')}</Txt>
            <Txt v="body" style={[st.center, st.muted]}>{tr('Pendant tes séances et tes minuteurs, Liberate active « Ne pas déranger », puis le coupe à la fin. Les réveils et les contacts que tu as autorisés passent toujours.')}</Txt>
            {status === 'needs-access' ? (
              <>
                <Txt v="small" style={[st.center, { marginTop: space.md }]}>{tr('Android demande ton accord une seule fois : active Liberate dans la liste qui s’ouvre.')}</Txt>
                <Button label={tr('Autoriser Liberate')} onPress={() => openFocusAccess()} style={{ marginTop: space.lg }} />
                <Button kind="link" label={tr('Plus tard')} onPress={onClose} />
              </>
            ) : (
              <Button label={tr('C’est activé')} onPress={() => { onRetry?.(); onClose(); }} style={{ marginTop: space.lg }} />
            )}
          </>
        )}
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7 },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,14,22,0.35)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: space.xl, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.handle, marginBottom: space.lg },
  icon: { alignSelf: 'center', width: 64, height: 64, borderRadius: 22, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  center: { textAlign: 'center' },
  muted: { color: colors.muted, marginTop: 6 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: space.md },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
});

/** Libellé et explication de l’état « Ne pas déranger », pour les écrans de réglages. */
export const FOCUS_LABEL: Record<ReturnType<typeof currentFocusStatus>, [string, string]> = {
  ready: [tr('Accès « Ne pas déranger » autorisé'), tr('Liberate l’active et le coupe tout seul.')],
  'needs-access': [tr('Autoriser « Ne pas déranger »'), tr('Android demande ton accord une seule fois.')],
  'ios-setup': [tr('Configurer sur iPhone'), tr('Une Concentration qui s’active quand tu ouvres Liberate.')],
  'ios-ready': [tr('Configuré sur iPhone'), tr('Ta Concentration s’active à l’ouverture de Liberate.')],
  unavailable: [tr('Disponible dans l’appli mobile'), tr('Sur Android et iPhone.')],
};
