import type { Lang } from '@/i18n';

/** Chiffres latins partout, y compris en arabe, pour rester cohérent avec les textes de l'appli. */
const locale = (lang: Lang) => (lang === 'ar' ? 'ar-u-nu-latn' : lang);

const pad = (n: number) => String(n).padStart(2, '0');

/** Heure lisible dans la langue (« 19:00 », « 7:00 PM »…) à partir de minutes depuis minuit. */
export function fmtMinute(minute: number, lang: Lang) {
  const h = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  try {
    return new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, h, m));
  } catch {
    return `${pad(h)}:${pad(m)}`;
  }
}

/** Jour et heure d'un rappel à venir (« lundi 19:00 »). */
export function fmtWhen(at: number, lang: Lang) {
  const d = new Date(at);
  try {
    const day = new Intl.DateTimeFormat(locale(lang), { weekday: 'long' }).format(d);
    return `${day} · ${fmtMinute(d.getHours() * 60 + d.getMinutes(), lang)}`;
  } catch {
    return `${d.getDate()}/${d.getMonth() + 1} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}

/** Date d'un jour AAAA-MM-JJ (« vendredi 18 décembre »). */
export function fmtDay(day: string, lang: Lang) {
  const [y, mo, d] = day.split('-').map(Number);
  try {
    return new Intl.DateTimeFormat(locale(lang), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(y, mo - 1, d));
  } catch {
    return day;
  }
}
