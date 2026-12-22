import type { GlyphName } from '@/components/brand';
import type { Lang, TKey } from '@/i18n';
import { translate } from '@/i18n';
import type { GoalId, Quest } from '@/lib/types';
import type { DomainId } from '@/theme';

/** Textes et pictogrammes de chaque objectif proposé au premier lancement (dans l'ordre d'affichage). */
export const GOAL_CONTENT: { id: GoalId; domain: DomainId; icon: GlyphName; label: TKey; benefit: TKey; quest: TKey }[] = [
  { id: 'salle', domain: 'corps', icon: 'dumbbell', label: 'goalSalle', benefit: 'benefitSalle', quest: 'questSalle' },
  { id: 'nutri', domain: 'corps', icon: 'food', label: 'goalNutri', benefit: 'benefitNutri', quest: 'questNutri' },
  { id: 'sommeil', domain: 'corps', icon: 'moon', label: 'goalSommeil', benefit: 'benefitSommeil', quest: 'questSommeil' },
  { id: 'apprendre', domain: 'esprit', icon: 'book', label: 'goalApprendre', benefit: 'benefitApprendre', quest: 'questApprendre' },
  { id: 'moral', domain: 'esprit', icon: 'smile', label: 'goalMoral', benefit: 'benefitMoral', quest: 'questMoral' },
  { id: 'famille', domain: 'liens', icon: 'today', label: 'goalFamille', benefit: 'benefitFamille', quest: 'questFamille' },
  { id: 'amis', domain: 'liens', icon: 'users', label: 'goalAmis', benefit: 'benefitAmis', quest: 'questAmis' },
  { id: 'couple', domain: 'liens', icon: 'couple', label: 'goalCouple', benefit: 'benefitCouple', quest: 'questCouple' },
  { id: 'sortir', domain: 'fun', icon: 'compass', label: 'goalSortir', benefit: 'benefitSortir', quest: 'questSortir' },
  { id: 'ecran', domain: 'fun', icon: 'phone', label: 'goalEcran', benefit: 'benefitEcran', quest: 'questEcran' },
];

export const DOMAIN_KEY: Record<DomainId, TKey> = { corps: 'domainCorps', esprit: 'domainEsprit', liens: 'domainLiens', fun: 'domainFun' };

/** Quête → objectif qui l'a créée (pour la traduire). */
const QUEST_GOAL: Record<string, GoalId> = {
  gym: 'salle',
  meal: 'nutri',
  sleep: 'sommeil',
  learn: 'apprendre',
  mood: 'moral',
  family: 'famille',
  friend: 'amis',
  couple: 'couple',
  outing: 'sortir',
  screen: 'ecran',
};

/** Domaine d'une quête d'après son identifiant (les sorties « irl » comptent dans Fun). */
export function questDomain(id: string): DomainId | null {
  if (id === 'irl' || id.startsWith('irl-')) return 'fun';
  if (id.startsWith('duo-')) return 'liens';
  const g = QUEST_GOAL[id];
  return GOAL_CONTENT.find((x) => x.id === g)?.domain ?? null;
}

/** Titre d'une quête dans la langue choisie. En français, le titre détaillé d'origine. */
export function questTitle(q: Quest, lang: Lang): string {
  if (lang === 'fr') return q.title;
  const g = QUEST_GOAL[q.id];
  const c = GOAL_CONTENT.find((x) => x.id === g);
  return c ? translate(lang, c.quest) : q.title;
}

/** Remplit un texte avec le prénom, en retirant proprement sa place (et la virgule qui l'entoure) s'il manque. */
export function withName(s: string, name: string) {
  const n = name.trim();
  if (n) return s.replace('{name}', n);
  return s
    .replace(/\s*[,،，]\s*\{name\}/, '')
    .replace(/\{name\}\s*[,،，]\s*/, '')
    .replace(/\s*\{name\}/, '')
    .trim();
}
