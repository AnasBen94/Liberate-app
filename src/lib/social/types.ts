import type { Duo, DuoQuestId, DuoWord } from '@/lib/duo';
import type { Memoji, PicMode } from '@/lib/memoji';
import type { PortraitId } from '@/lib/portraits';

/** Amis, discussions et moment photo du jour. */

export interface Friend {
  id: string;
  prenom: string;
  pseudo?: string | null;
  /** Photo vérifiée (chemin dans le stockage), couleur de profil et niveau, pour sa photo et son cadre. */
  photo?: string | null;
  color?: number | null;
  level?: number | null;
  /** Ce qu'il a choisi d'afficher (avatar, photo, initiale) et son avatar. */
  picMode?: PicMode | null;
  memoji?: Memoji | null;
  /** Avatar 3D prêt à choisir. */
  portrait?: PortraitId | null;
  /** Image de son avatar de l'Atelier (chemin dans le stockage). */
  avatarPath?: string | null;
  /** Ami fictif de l'aperçu (mode démo, sans serveur). */
  demo?: boolean;
}

export type MessageKind = 'text' | 'voice' | 'photo';

export type MediaBucket = 'chat' | 'moments' | 'stories';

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
  /** Réponse à une story. */
  storyId?: string | null;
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

/**
 * Story de 24 h, visible par ses amis seulement. « quest » : une quête validée (mise en avant, plus d'XP) ;
 * « free » : une photo libre.
 */
export type StoryKind = 'quest' | 'free';

export interface Story {
  id: string;
  userId: string;
  kind: StoryKind;
  media: Media;
  caption: string | null;
  questTitle: string | null;
  xp: number | null;
  createdAt: number;
}

export interface NewStory {
  kind: StoryKind;
  fileUri: string;
  caption?: string;
  questId?: string;
  questTitle?: string;
  xp?: number;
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
  storyId?: string;
}

/** Où on en est avec quelqu'un trouvé par recherche. */
export type FriendState = 'none' | 'sent' | 'received' | 'friend';

export interface UserResult {
  id: string;
  pseudo: string;
  state: FriendState;
}

export interface FriendRequest {
  id: string;
  pseudo: string | null;
  prenom: string;
  createdAt: number;
}

export interface SocialProfile {
  pseudo: string | null;
  /** null = réglage par défaut selon l'âge (adulte : visible, 15-17 ans : invisible). */
  discoverable: boolean | null;
  minor: boolean | null;
}

export type PseudoError = 'invalid' | 'taken' | 'network';
export type RequestError = 'self' | 'not_found' | 'age_unknown' | 'pseudo_required' | 'limit' | 'network';

export type DuoError = 'not_friend' | 'exists' | 'limit' | 'invalid' | 'network';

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
  mediaUrl(bucket: MediaBucket, media: Media): Promise<Media>;
  /** Stories des dernières 24 h : les miennes et celles de mes amis. */
  stories(): Promise<Story[]>;
  postStory(s: NewStory): Promise<Story>;
  deleteStory(id: string): Promise<void>;
  block(friendId: string): Promise<void>;
  profile(): Promise<SocialProfile>;
  setPseudo(pseudo: string): Promise<{ ok: true; pseudo: string } | { ok: false; error: PseudoError }>;
  setDiscoverable(visible: boolean): Promise<void>;
  /** Recherche par pseudo (3 caractères minimum ; pseudo exact entre 15-17 ans). */
  search(q: string): Promise<UserResult[]>;
  request(userId: string): Promise<{ ok: true; state: FriendState } | { ok: false; error: RequestError }>;
  cancelRequest(userId: string): Promise<void>;
  /** Demandes reçues, en attente. */
  requests(): Promise<FriendRequest[]>;
  respond(userId: string, accept: boolean): Promise<boolean>;
  /** Mes quêtes à deux, propositions comprises. `day` : aujourd'hui, à l'heure du téléphone. */
  duos(day: string): Promise<Duo[]>;
  proposeDuo(friendId: string, quest: DuoQuestId): Promise<{ ok: true } | { ok: false; error: DuoError }>;
  answerDuo(id: string, accept: boolean): Promise<boolean>;
  /** J'ai fait la mienne, avec un mot pour l'autre si je veux. Peut être renvoyé sans risque. */
  checkDuo(id: string, day: string, word: DuoWord | null): Promise<boolean>;
  leaveDuo(id: string): Promise<void>;
  report(r: { targetId: string; messageId?: string; momentId?: string; storyId?: string; reason: ReportReason }): Promise<void>;
}
