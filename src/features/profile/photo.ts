/**
 * Photo de profil : prise ou choisie, recadrée en carré (affichée en rond), compressée en 512 px,
 * gardée sur le téléphone, puis vérifiée par le serveur (modération) avant d'être visible par les amis.
 *
 * Permissions : l'appareil photo est demandé seulement au moment de prendre la photo. La galerie
 * passe par le sélecteur du système, qui ne demande aucun accès à toutes les photos.
 */
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Linking, Platform } from 'react-native';

import { permissionOutcome, uploadName } from '@/lib/identity';
import { supabase } from '@/lib/supabase';

export type PickResult = { ok: true; uri: string } | { ok: false; reason: 'canceled' | 'denied' | 'settings' | 'error' };

const SIZE = 512;
const QUALITY = 0.7;

/** Ouvre les réglages du téléphone (permission refusée pour de bon). */
export const openPhoneSettings = () => Linking.openSettings().catch(() => undefined);

async function cameraAllowed(): Promise<'granted' | 'denied' | 'settings'> {
  const now = await ImagePicker.getCameraPermissionsAsync();
  const first = permissionOutcome(now);
  if (first !== 'ask') return first === 'granted' ? 'granted' : 'settings';
  const asked = await ImagePicker.requestCameraPermissionsAsync();
  const after = permissionOutcome(asked);
  return after === 'granted' ? 'granted' : after === 'ask' ? 'denied' : 'settings';
}

/** Redimensionne en 512 × 512 et compresse en JPEG, puis range la photo dans les documents de l'appli. */
async function prepare(uri: string): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri).resize({ width: SIZE, height: SIZE });
  const image = await ctx.renderAsync();
  const out = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });
  if (Platform.OS === 'web') return out.uri;
  const dest = new File(Paths.document, `profile-${Date.now()}.jpg`);
  new File(out.uri).copy(dest);
  // Les copies de travail (appareil photo, recadrage) ne restent pas dans le cache.
  for (const temp of [uri, out.uri]) deleteTemp(temp);
  return dest.uri;
}

function deleteTemp(uri: string) {
  if (!uri.startsWith(Paths.cache.uri)) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // le système videra le cache
  }
}

/** Prend ou choisit une photo, recadrée en carré. */
export async function pickProfilePhoto(from: 'camera' | 'library'): Promise<PickResult> {
  try {
    if (from === 'camera') {
      const allowed = await cameraAllowed();
      if (allowed !== 'granted') return { ok: false, reason: allowed };
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: true, aspect: [1, 1], quality: 1, exif: false };
    const r = from === 'camera'
      ? await ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.front })
      : await ImagePicker.launchImageLibraryAsync(options);
    if (r.canceled || !r.assets?.length) return { ok: false, reason: 'canceled' };
    return { ok: true, uri: await prepare(r.assets[0].uri) };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/** Retire l'ancienne photo du téléphone (sans erreur si elle n'existe plus). */
export function deleteLocalPhoto(uri: string | null | undefined) {
  if (!uri || Platform.OS === 'web' || !uri.startsWith(Paths.document.uri)) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // déjà effacée
  }
}

export type UploadResult = { ok: true; path: string | null } | { ok: false; reason: string };

/**
 * Envoie la photo au serveur pour vérification. Sans compte (aperçu), elle reste sur le téléphone :
 * `path: null`. Une photo refusée n'est jamais affichée aux autres.
 */
/** `kind: 'avatar'` : l'image de l'avatar de l'Atelier, rangée à part de la photo. */
export async function uploadProfilePhoto(uri: string, userId: string | null, kind: 'photo' | 'avatar' = 'photo'): Promise<UploadResult> {
  if (!supabase || !userId) return { ok: true, path: null };
  const path = `${userId}/${uploadName()}`;
  try {
    const bytes = Platform.OS === 'web' ? await (await fetch(uri)).arrayBuffer() : await new File(uri).arrayBuffer();
    const up = await supabase.storage.from('avatars').upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
    if (up.error) return { ok: false, reason: 'network' };
    const { data, error } = await supabase.functions.invoke('profile-photo', { body: { action: 'set', path, kind } });
    if (error) {
      // Erreur HTTP : la raison est dans le corps de la réponse quand il y en a une.
      const ctx = (error as { context?: Response }).context;
      const body = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
      return { ok: false, reason: (body as { reason?: string } | null)?.reason ?? 'network' };
    }
    const r = data as { ok?: boolean; path?: string; reason?: string };
    return r.ok && r.path ? { ok: true, path: r.path } : { ok: false, reason: r.reason ?? 'refused' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

/** Retire la photo du serveur. */
export async function removeProfilePhoto(userId: string | null): Promise<boolean> {
  if (!supabase || !userId) return true;
  const { error } = await supabase.functions.invoke('profile-photo', { body: { action: 'remove' } });
  return !error;
}

/** Adresse temporaire d'une photo vérifiée (la sienne ou celle d'un ami), pour l'afficher. */
export async function photoUrl(path: string): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.storage.from('avatars').createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
