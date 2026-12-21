/**
 * « Un avatar qui me ressemble » : le selfie part vers la fonction `avatar-scan`, qui renvoie des réglages
 * pour l'Atelier. La photo est effacée du téléphone juste après, et le serveur ne la garde pas.
 */
import { readAsBase64 } from '@/lib/ai';
import { supabase } from '@/lib/supabase';

import { deleteLocalPhoto, pickProfilePhoto } from './photo';

export type AvatarScan = { ok: true; proposals: string[]; scarf: boolean } | { ok: false; reason: string };

/** Il faut un compte : la fonction refuse les appels anonymes. */
export const canScan = (userId: string | null) => !!supabase && !!userId;

export async function scanFace(from: 'camera' | 'library', onSend: () => void): Promise<AvatarScan> {
  const picked = await pickProfilePhoto(from);
  if (!picked.ok) return picked;
  onSend();
  try {
    if (!supabase) return { ok: false, reason: 'auth' };
    const data = await readAsBase64(picked.uri);
    const res = await supabase.functions.invoke('avatar-scan', { body: { data } });
    if (res.error) {
      // Erreur HTTP : la raison est dans le corps de la réponse quand il y en a une.
      const ctx = (res.error as { context?: Response }).context;
      const body = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
      return { ok: false, reason: (body as { reason?: string } | null)?.reason ?? 'network' };
    }
    const r = res.data as { ok?: boolean; proposals?: unknown; scarf?: boolean; reason?: string };
    const proposals = Array.isArray(r.proposals) ? r.proposals.filter((p): p is string => typeof p === 'string') : [];
    return r.ok && proposals.length ? { ok: true, proposals, scarf: !!r.scarf } : { ok: false, reason: r.reason ?? 'unavailable' };
  } catch {
    return { ok: false, reason: 'network' };
  } finally {
    deleteLocalPhoto(picked.uri);
  }
}
