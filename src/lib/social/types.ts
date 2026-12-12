/** Amis, discussions et moment photo du jour. */

export interface Friend {
  id: string;
  prenom: string;
  /** Ami fictif de l'aperçu (mode démo, sans serveur). */
  demo?: boolean;
}

export type MessageKind = 'text' | 'voice' | 'photo';

/**
 * Une image ou un son : chemin dans le stockage ou adresse locale (texte), ou image intégrée à l'appli
 * (nombre sur téléphone, objet { uri } sur le web).
 */
export type Media = string | number | { uri: string; width?: number; height?: number };

export interface ChatMessage {
  id: string;
  from: string;
  to: string;
  kind: MessageKind;
  body: string | null;
  media: Media | null;
  durationMs: number | null;
  momentId: string | null;
  createdAt: number;
  readAt: number | null;
}

export interface Moment {
  id: string;
  userId: string;
  day: string;
  back: Media;
  front: Media;
  caption: string | null;
  createdAt: number;
}

export interface TodayMoments {
  mine: Moment | null;
  /** Visibles seulement après avoir posté le sien. */
  friends: Moment[];
  /** Amis qui ont posté (affiché flouté tant qu'on n'a pas posté). */
  postedCount: number;
}

export type InviteError = 'invalid' | 'self' | 'blocked' | 'age_unknown' | 'age_mismatch' | 'network';
export type ReportReason = 'harcelement' | 'contenu_sexuel' | 'violence' | 'spam' | 'autre';

export interface OutgoingMessage {
  kind: MessageKind;
  body?: string;
  /** Fichier local à envoyer (photo ou note vocale). */
  fileUri?: string;
  mime?: string;
  durationMs?: number;
  momentId?: string;
}

export interface SocialApi {
  mode: 'demo' | 'live';
  me: string;
  friends(): Promise<Friend[]>;
  createInvite(): Promise<string>;
  acceptInvite(code: string): Promise<{ ok: true; friend: Friend } | { ok: false; error: InviteError }>;
  conversation(friendId: string): Promise<ChatMessage[]>;
  /** Dernier message de chaque discussion, pour la liste. */
  inbox(): Promise<Record<string, ChatMessage>>;
  send(friendId: string, msg: OutgoingMessage): Promise<ChatMessage>;
  markRead(friendId: string): Promise<void>;
  /** Nouveaux messages reçus en direct. Renvoie de quoi se désabonner. */
  subscribe(onMessage: (m: ChatMessage) => void): () => void;
  today(day: string): Promise<TodayMoments>;
  postMoment(day: string, backUri: string, frontUri: string, caption: string): Promise<Moment>;
  /** Adresse affichable (lien signé d'une heure, ou fichier local). */
  mediaUrl(bucket: 'chat' | 'moments', media: Media): Promise<Media>;
  block(friendId: string): Promise<void>;
  report(r: { targetId: string; messageId?: string; momentId?: string; reason: ReportReason }): Promise<void>;
}
