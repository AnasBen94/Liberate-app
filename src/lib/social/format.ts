import { tr } from '@/i18n/tr';
/** Durée lisible d'une note vocale (« 0:12 »). */
export const fmtDuration = (ms: number | null) => {
  const s = Math.round((ms ?? 0) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Aperçu d'un message dans la liste des discussions. */
export function preview(m: { kind: string; body: string | null; durationMs: number | null }) {
  if (m.kind === 'voice') return tr('Note vocale · {0}', fmtDuration(m.durationMs));
  if (m.kind === 'photo') return m.body ? tr('Photo · {0}', m.body) : tr('Photo');
  return m.body ?? '';
}
