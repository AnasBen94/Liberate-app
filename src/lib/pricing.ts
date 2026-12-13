import { tr, locale } from '@/i18n/tr';
/**
 * Offres affichées sur le paywall. Les vrais prix viendront de RevenueCat (offerings) ;
 * ces valeurs servent de repli et de base aux premiers tests A/B.
 * Règle : le montant réellement facturé est toujours le plus visible.
 */
export interface Offer {
  id: 'annual' | 'monthly';
  label: string;
  price: number; // montant facturé, en euros
  period: 'an' | 'mois';
  trialDays: number;
}

export const OFFERS: Offer[] = [
  { id: 'annual', label: tr('Annuel'), price: 49.99, period: 'an', trialDays: 7 },
  { id: 'monthly', label: tr('Mensuel'), price: 9.99, period: 'mois', trialDays: 0 },
];

export const euro = (n: number) =>
  n.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

export const monthlyEquivalent = (o: Offer) => (o.period === 'an' ? o.price / 12 : o.price);

export const PREMIUM_FEATURES = [
  tr('Scan photo de tes repas par IA'),
  tr('Saisie vocale des repas'),
  tr('Coach IA illimité'),
  tr('Programmes de salle complets'),
  tr('Objectifs qui s’ajustent chaque semaine'),
  tr('Statistiques avancées et récap complet'),
];
