import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, Glyph } from '@/components/brand';
import { Button, Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { success } from '@/lib/device';
import { PREMIUM_FEATURES, euro, monthlyEquivalent, type Offer } from '@/lib/pricing';
import { getOffers, purchase, purchasesAreSimulated, restore } from '@/lib/purchases';
import { useApp } from '@/store/app';
import { colors, radius, space } from '@/theme';
import { tr, locale } from '@/i18n/tr';

/**
 * Paywall honnête : le montant réellement facturé est le texte de prix le plus grand,
 * la fin d'essai et le rappel sont datés, la version gratuite reste accessible.
 */

const fmtDate = (d: Date) => d.toLocaleDateString(locale(), { day: 'numeric', month: 'long' });

export default function Paywall() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const setPaywallResult = useApp((s) => s.setPaywallResult);
  const prenom = useApp((s) => s.profile.prenom);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [sel, setSel] = useState<Offer['id']>('annual');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    getOffers().then(setOffers);
    track('paywall_viewed', { from: from ?? 'app' });
  }, [from]);

  const offer = offers.find((o) => o.id === sel);
  const leave = () => {
    if (from === 'onboarding') router.replace('/(tabs)');
    else router.back();
  };

  const buy = async () => {
    if (!offer) return;
    setBusy(true);
    const r = await purchase(offer);
    setBusy(false);
    if (!r.ok) {
      setMsg(tr('L\'achat n\'a pas abouti. Aucun montant n\'a été prélevé.'));
      return;
    }
    success();
    setPaywallResult(true, offer.trialDays);
    track(r.trial ? 'trial_started' : 'purchase_completed', { offer: offer.id });
    leave();
  };

  const skip = () => {
    setPaywallResult(false, 0);
    track('paywall_skipped', { from: from ?? 'app' });
    leave();
  };

  const today = new Date();
  const remind = offer ? new Date(today.getTime() + Math.max(0, offer.trialDays - 2) * 86400000) : today;
  const charge = offer ? new Date(today.getTime() + offer.trialDays * 86400000) : today;

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={st.body}>
        <View style={st.top}>
          <AppIcon size={64} />
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={skip} style={st.close}>
            <Txt v="h3" style={{ color: colors.muted }}>✕</Txt>
          </Pressable>
        </View>

        <Txt v="title" style={{ marginTop: space.lg }}>{prenom ? tr('{0}, débloque tout Liberate', prenom) : tr('Débloque tout Liberate')}</Txt>
        <Txt v="body" style={{ color: colors.muted, marginTop: 6 }}>{tr('Ton plan est prêt. Premium t’aide à le tenir.')}</Txt>

        <View style={{ marginTop: space.xl, gap: 10 }}>
          {PREMIUM_FEATURES.map((f) => (
            <View key={f} style={st.feature}>
              <View style={st.tick}><Glyph name="check" size={14} color={colors.onBrand} /></View>
              <Txt v="body" style={{ flex: 1 }}>{f}</Txt>
            </View>
          ))}
        </View>

        <View style={{ marginTop: space.xl, gap: 12 }}>
          {offers.map((o) => {
            const on = o.id === sel;
            return (
              <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setSel(o.id)} style={[st.offer, on && st.offerOn]}>
                <View style={[st.radio, on && { borderColor: colors.accent }]}>{on ? <View style={st.radioDot} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Txt v="label">{o.label}{o.trialDays ? tr(' · {0} jours gratuits', o.trialDays) : ''}</Txt>
                  <Txt v="h2" style={{ marginTop: 2 }}>{euro(o.price)} <Txt v="body" style={{ color: colors.muted }}>{o.period === 'an' ? tr('par an') : tr('par mois')}</Txt></Txt>
                  {o.period === 'an' ? <Txt v="caption">{tr('soit {0} par mois, facturé {1} une fois par an', euro(monthlyEquivalent(o)), euro(o.price))}</Txt> : <Txt v="caption">{tr('sans engagement')}</Txt>}
                </View>
              </Pressable>
            );
          })}
        </View>

        {offer && offer.trialDays > 0 && (
          <View style={st.timeline}>
            {[
              ["Aujourd'hui", 'Accès complet, rien à payer'],
              [fmtDate(remind), 'On te prévient avant la fin de l’essai'],
              [fmtDate(charge), `${euro(offer.price)} prélevés, sauf si tu annules avant`],
            ].map(([d, t], k) => (
              <View key={k} style={st.tlRow}>
                <View style={[st.tlDot, k === 0 && { backgroundColor: colors.brand }]} />
                <View style={{ flex: 1 }}>
                  <Txt v="label">{d}</Txt>
                  <Txt v="small">{t}</Txt>
                </View>
              </View>
            ))}
          </View>
        )}

        {msg ? <Txt v="small" style={{ color: colors.danger, marginTop: space.md }}>{msg}</Txt> : null}
        {purchasesAreSimulated ? <Txt v="caption" style={{ marginTop: space.md, color: colors.accent }}>{tr('Aperçu : paiement simulé, aucun montant réel.')}</Txt> : null}
      </ScrollView>

      <View style={st.foot}>
        <Button
          label={offer?.trialDays ? tr('Commencer mes {0} jours gratuits', offer.trialDays) : offer ? tr('S\'abonner pour {0} par {1}', euro(offer.price), tr(offer.period)) : tr('Chargement…')}
          onPress={buy}
          loading={busy}
          disabled={!offer}
        />
        <Txt v="caption" style={{ textAlign: 'center', marginTop: 8 }}>{tr('Annulable à tout moment dans les réglages de ton compte Apple ou Google.')}</Txt>
        <View style={st.links}>
          <Button kind="link" label={tr('Continuer en gratuit')} onPress={skip} />
          <Button
            kind="link"
            label={tr('Restaurer mes achats')}
            onPress={async () => {
              const r = await restore();
              setMsg(r.premium ? null : tr('Aucun abonnement trouvé sur ce compte.'));
              if (r.premium) {
                setPaywallResult(true, 0);
                leave();
              }
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.xl, paddingBottom: space.xl },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: space.lg },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  offer: { flexDirection: 'row', gap: 14, alignItems: 'center', borderWidth: 2, borderColor: colors.line, borderRadius: radius.lg, padding: 16 },
  offerOn: { borderColor: colors.accent, backgroundColor: colors.brandSoft },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.handle, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.brand },
  timeline: { marginTop: space.xl, backgroundColor: colors.card, borderRadius: radius.xl, padding: space.lg, gap: 14 },
  tlRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  tlDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.handle, marginTop: 5 },
  foot: { paddingHorizontal: space.xl, paddingBottom: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.line },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 4, flexWrap: 'wrap' },
});
