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
  { id: 'annual', label: 'Annuel', price: 49.99, period: 'an', trialDays: 7 },
  { id: 'monthly', label: 'Mensuel', price: 9.99, period: 'mois', trialDays: 0 },
];

export const euro = (n: number) =>
  n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

export const monthlyEquivalent = (o: Offer) => (o.period === 'an' ? o.price / 12 : o.price);

export const PREMIUM_FEATURES = [
  'Scan photo de tes repas par IA',
  'Saisie vocale des repas',
  'Coach IA illimité',
  'Programmes de salle complets',
  'Objectifs qui s’ajustent chaque semaine',
  'Statistiques avancées et récap complet',
];
