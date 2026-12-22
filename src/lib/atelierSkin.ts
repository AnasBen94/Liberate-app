import { colors, isDark } from '@/theme';

const c = colors;

/** Couleurs de l'appli posées par-dessus l'Atelier (page web de création d'avatar), en clair comme en sombre. */
export const ATELIER_CSS = [
  `body{background:${c.bg}!important;color:${c.ink}!important;color-scheme:${isDark ? 'dark' : 'light'}}`,
  `button,label,select{background:${c.surface};border-color:${c.line}!important;color:${c.ink}}`,
  `article{background:${c.surface}!important}`,
  `body aside{background:${c.brandSoft}!important}`,
  `nav button[aria-pressed=true],.primary,#liberateUse{background:${c.dark}!important;border-color:${c.dark}!important;color:${c.onBrand}!important}`,
  `#tools button{background:none!important;border-color:transparent!important;color:${c.muted}!important}`,
  `#tools button[aria-pressed=true]{border-color:${c.accent}!important;color:${c.accent}!important}`,
  `#grid button{background:${isDark ? c.field : '#faf9fd'};border-color:${isDark ? c.field : '#f1eefb'}!important}`,
  `#grid button[aria-pressed=true]{background:${c.brandSoft};border-color:${c.accent}!important;box-shadow:0 0 0 1px ${c.accent};color:${c.accent}}`,
  `#view{background:transparent!important}`,
  `small,p{color:${c.muted}}#note{background:${c.brandSoft}}`,
  `#liberateBar{background:linear-gradient(${c.bg}00,${c.bg} 30%)!important}`,
].join('');

/** À injecter au chargement de la page. */
export const ATELIER_SKIN = `(function(){var s=document.createElement('style');s.textContent=${JSON.stringify(ATELIER_CSS)};document.head.appendChild(s)})();true;`;
