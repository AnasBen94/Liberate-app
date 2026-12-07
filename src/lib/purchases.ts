import { OFFERS, type Offer } from './pricing';

/**
 * Achats in-app. Socle : implémentation simulée, même interface que RevenueCat
 * (getOfferings, purchase, restore). Pour passer en réel : installer react-native-purchases,
 * remplacer le corps de ces fonctions, garder les signatures.
 */
export const purchasesAreSimulated = true;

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
