import { OFFERS, type Offer } from './pricing';

/**
 * Achats in-app. Socle : implémentation simulée, même interface que RevenueCat
 * (getOfferings, purchase, restore). Pour passer en réel : installer react-native-purchases,
 * remplacer le corps de ces fonctions, garder les signatures.
 */
export const purchasesAreSimulated = true;

/**
 * L'offre Premium ne s'affiche que si le paiement est réel. Une version publiée ne doit jamais montrer un faux
 * paiement (refus de l'App Store et de Google Play) : tant que les achats sont simulés, tout est ouvert et rien
 * n'est proposé à l'achat. En développement, ou avec EXPO_PUBLIC_PAYWALL_DEMO=1, l'écran reste visible pour les démos.
 */
export const paywallEnabled =
  !purchasesAreSimulated || (typeof __DEV__ !== 'undefined' && __DEV__) || process.env.EXPO_PUBLIC_PAYWALL_DEMO === '1';

export async function getOffers(): Promise<Offer[]> {
  return OFFERS;
}

export async function purchase(offer: Offer): Promise<{ ok: boolean; premium: boolean; trial: boolean }> {
  await new Promise((r) => setTimeout(r, 700));
  return { ok: true, premium: true, trial: offer.trialDays > 0 };
}

export async function restore(): Promise<{ premium: boolean }> {
  await new Promise((r) => setTimeout(r, 500));
  return { premium: false };
}
