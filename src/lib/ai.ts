/**
 * IA intégrée. Avec Supabase configuré, tout passe par les Edge Functions `ai-import` et
 * `coach-chat` (la clé de l'API IA ne quitte jamais le serveur). Sans serveur, l'aperçu
 * utilise des exemples et un coach local basé sur des règles, clairement signalés.
 */
import { File as ExpoFile } from 'expo-file-system';
import { Platform } from 'react-native';

import { localCoach } from './coachLocal';
import {
  ImportError,
  SAMPLE_PROGRAM,
  SAMPLE_TIMETABLE,
  parseImport,
  type DocKind,
  type ImportResult,
  type Program,
  type Timetable,
} from './organizer';
import { isSupabaseConfigured, supabase } from './supabase';
import type { CoachContext } from './coachLocal';
import { currentLang, tr } from '@/i18n/tr';

export const aiIsLive = isSupabaseConfigured;
export const FREE_CHAT_PER_DAY = 5;

export interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: string;
  card?: { type: 'import'; result: ImportResult } | { type: 'week' };
}

export interface PickedFile {
  base64: string;
  mediaType: string;
  name: string;
}

/** Lit un fichier choisi en base64, sur téléphone comme sur le web. */
export async function readAsBase64(uri: string, inlineBase64?: string | null): Promise<string> {
  if (inlineBase64) return inlineBase64.replace(/^data:[^;]+;base64,/, '');
  if (uri.startsWith('data:')) return uri.replace(/^data:[^;]+;base64,/, '');
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).replace(/^data:[^;]+;base64,/, ''));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }
  return new ExpoFile(uri).base64();
}

export async function readDocument(file: PickedFile, kind: DocKind): Promise<ImportResult> {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 1400));
    const importedAt = new Date().toISOString();
    return kind === 'programme'
      ? { kind, program: { ...SAMPLE_PROGRAM, importedAt } }
      : { kind, timetable: { ...SAMPLE_TIMETABLE, importedAt } };
  }
  const { data, error } = await supabase.functions.invoke('ai-import', {
    body: { kind, mediaType: file.mediaType, data: file.base64 },
  });
  if (error) {
    const status = (error as { context?: { status?: number } }).context?.status;
    if (status === 429) throw new ImportError("Tu as atteint la limite d'imports pour aujourd'hui. Réessaie demain.");
    throw new ImportError("La lecture n'a pas abouti. Vérifie ta connexion et réessaie.");
  }
  return parseImport((data as { result?: unknown })?.result, kind);
}

export type { CoachContext } from './coachLocal';

export async function askCoach(history: ChatMsg[], ctx: CoachContext, docs: { program: Program | null; timetable: Timetable | null; seances: number }): Promise<string> {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 700));
    return localCoach(history[history.length - 1]?.text ?? '', ctx, docs);
  }
  const { data, error } = await supabase.functions.invoke('coach-chat', {
    body: { messages: history.map((m) => ({ role: m.role, text: m.text })), context: ctx, lang: currentLang() },
  });
  if (error || !(data as { reply?: string })?.reply) return tr('Je n\'arrive pas à te répondre pour l\'instant. Réessaie dans un moment.');
  return (data as { reply: string }).reply;
}

export { localCoach };
