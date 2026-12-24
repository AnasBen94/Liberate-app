import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { MemojiView } from '@/components/memoji';
import { HALO, PORTRAIT_IMAGE } from '@/components/portraits';
import { photoUrl } from '@/features/profile/photo';
import { effectiveMode, type Memoji, type PicMode } from '@/lib/memoji';
import { isPortrait, type PortraitId } from '@/lib/portraits';
import { STAGE_RING, colorAt, colorFor, initial, stageOf, type Stage } from '@/lib/identity';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

/** Adresses temporaires des photos (1 h), gardées 50 minutes pour ne pas les redemander à chaque écran. */
const cache = new Map<string, { url: string; until: number }>();
const fresh = (path: string) => {
  const c = cache.get(path);
  return c && c.until > Date.now() ? c.url : null;
};

function useRemotePhoto(path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(() => (path ? fresh(path) : null));
  useEffect(() => {
    if (!path) return;
    if (fresh(path)) return;
    let alive = true;
    void photoUrl(path).then((u) => {
      if (!u) return;
      cache.set(path, { url: u, until: Date.now() + 50 * 60 * 1000 });
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [path]);
  return path ? (url ?? cache.get(path)?.url ?? null) : null;
}

/** Symbole de progression : œuf, chenille, cocon, papillon, papillon doré. */
export function StageGlyph({ stage, size, color = colors.white }: { stage: Stage; size: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {stage === 'egg' ? <Ellipse cx="12" cy="13" rx="6.5" ry="8.5" fill={color} /> : null}
      {stage === 'caterpillar' ? (
        <>
          <Circle cx="5" cy="15" r="3.3" fill={color} />
          <Circle cx="10.5" cy="14" r="3.5" fill={color} />
          <Circle cx="16" cy="12.5" r="3.7" fill={color} />
          <Path d="M17.5 7.5 L16.5 4.5 M20 8.5 L21.5 5.8" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : null}
      {stage === 'cocoon' ? <Path d="M12 2 C17 6 18 14 12 22 C6 14 7 6 12 2 Z" fill={color} /> : null}
      {stage === 'butterfly' || stage === 'legend' ? (
        <>
          <Path d="M11.2 11 C8 3 2 4 2.5 9 C3 13 8 13 11.2 12.4 Z" fill={color} />
          <Path d="M12.8 11 C16 3 22 4 21.5 9 C21 13 16 13 12.8 12.4 Z" fill={color} />
          <Path d="M11.2 13.2 C7 14 4.5 18 7.5 20 C9.5 21.3 11 17 11.4 14.2 Z" fill={color} />
          <Path d="M12.8 13.2 C17 14 19.5 18 16.5 20 C14.5 21.3 13 17 12.6 14.2 Z" fill={color} />
          <Path d="M12 9 V19" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : null}
    </Svg>
  );
}

/** Initiale foncée sur une couleur claire, blanche sur une couleur foncée. */
function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 > 140 ? colors.onPastel : colors.white;
}

/** Silhouette neutre, sans genre : une tête et des épaules. */
function Silhouette({ size }: { size: number }) {
  return (
    <Svg width={size * 0.72} height={size * 0.72} viewBox="0 0 24 24">
      <Circle cx="12" cy="9" r="4.6" fill="rgba(255,255,255,0.9)" />
      <Path d="M3.5 22 C4.5 16.5 8 14.5 12 14.5 C16 14.5 19.5 16.5 20.5 22 Z" fill="rgba(255,255,255,0.9)" />
    </Svg>
  );
}

/**
 * Photo de profil ronde : l'avatar, la photo ou l'initiale (ou une silhouette) sur la couleur de profil,
 * selon le choix de la personne (`mode`). Sans choix : la photo s'il y en a une, sinon l'initiale.
 * Avec un niveau : un cadre à la couleur de l'étape et, si `badge`, le symbole de l'étape en bas à droite.
 */
export function ProfilePic({
  uri,
  hasPhoto,
  mode,
  memoji,
  portrait,
  avatarUri,
  hasAvatarImage,
  name,
  color,
  level,
  size,
  badge = false,
  ring,
  style,
}: {
  uri?: string | null;
  /** Une photo existe (même si son adresse n'est pas encore chargée). Par défaut : `uri` présent. */
  hasPhoto?: boolean;
  mode?: PicMode | null;
  memoji?: Memoji | null;
  /** Avatar 3D prêt à choisir (prioritaire). */
  portrait?: PortraitId | null;
  /** Image de l'avatar de l'Atelier (prioritaire sur l'ancien dessin). */
  avatarUri?: string | null;
  /** Une image d'avatar existe (même si son adresse n'est pas encore chargée). Par défaut : `avatarUri` présent. */
  hasAvatarImage?: boolean;
  name?: string | null;
  color?: number | null;
  level?: number;
  size: number;
  badge?: boolean;
  /** Bordure extérieure (par exemple blanche sur un fond coloré). */
  ring?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const stage = level ? stageOf(level) : null;
  const frame = stage ? Math.max(2, Math.round(size * 0.05)) : 0;
  const inner = size - frame * 2 - (ring ? 4 : 0);
  const letter = initial(name);
  const avatarImage = hasAvatarImage ?? !!avatarUri;
  const show = effectiveMode(mode, { photo: hasPhoto ?? !!uri, memoji: !!memoji || avatarImage || isPortrait(portrait) });
  const bg = colorAt(color ?? (name ? colorFor(name) : 0));
  const badgeSize = Math.max(16, Math.round(size * 0.32));
  return (
    <View accessible={false} style={[{ width: size, height: size }, style]}>
      <View
        style={[
          st.frame,
          { width: size, height: size, borderRadius: size / 2 },
          ring ? { borderWidth: 2, borderColor: ring } : null,
          stage ? { backgroundColor: STAGE_RING[stage] } : null,
        ]}
      >
        <View style={[st.inner, { width: inner, height: inner, borderRadius: inner / 2, backgroundColor: bg }]}>
          {show === 'avatar' && isPortrait(portrait) ? (
            <>
              <Image source={HALO} style={StyleSheet.absoluteFill} contentFit="fill" />
              <Image source={PORTRAIT_IMAGE[portrait]} style={StyleSheet.absoluteFill} contentFit="cover" />
            </>
          ) : show === 'avatar' && avatarImage ? (
            avatarUri ? <Image source={{ uri: avatarUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} /> : null
          ) : show === 'avatar' && memoji ? (
            <MemojiView memoji={memoji} size={inner} />
          ) : show === 'photo' ? (
            uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} /> : null
          ) : letter ? (
            <Text style={[st.letter, { fontSize: inner * 0.42, color: inkOn(bg) }]}>{letter}</Text>
          ) : (
            <Silhouette size={inner} />
          )}
        </View>
      </View>
      {badge && stage && size >= 40 ? (
        <View style={[st.badge, { width: badgeSize, height: badgeSize, borderRadius: badgeSize / 2, backgroundColor: STAGE_RING[stage] }]}>
          <StageGlyph stage={stage} size={badgeSize * 0.72} />
        </View>
      ) : null}
    </View>
  );
}

/** Mon image : mon avatar, ma photo (celle du téléphone, sinon celle du serveur) ou mon initiale, selon mon choix. */
export function MyPic(props: { size: number; badge?: boolean; ring?: string; style?: StyleProp<ViewStyle>; showLevel?: boolean }) {
  const photo = useApp((s) => s.profile.photo);
  const photoPath = useApp((s) => s.profile.photoPath);
  const prenom = useApp((s) => s.profile.prenom);
  const color = useApp((s) => s.profile.color);
  const level = useApp((s) => s.level);
  const picMode = useApp((s) => s.profile.picMode);
  const memoji = useApp((s) => s.profile.memoji);
  const portrait = useApp((s) => s.profile.portrait);
  const avatarImage = useApp((s) => s.profile.avatarImage);
  const avatarPath = useApp((s) => s.profile.avatarPath);
  const hasAvatarImage = !!(avatarImage || avatarPath);
  const show = effectiveMode(picMode, { photo: !!(photo || photoPath), memoji: !!memoji || hasAvatarImage || isPortrait(portrait) });
  const remote = useRemotePhoto(photo || show !== 'photo' ? null : photoPath);
  const remoteAvatar = useRemotePhoto(avatarImage || isPortrait(portrait) || show !== 'avatar' ? null : avatarPath);
  return (
    <ProfilePic
      {...props}
      uri={photo || remote}
      hasPhoto={!!(photo || photoPath)}
      mode={picMode}
      memoji={memoji}
      portrait={portrait}
      avatarUri={avatarImage || remoteAvatar}
      hasAvatarImage={hasAvatarImage}
      name={prenom}
      color={color ?? 0}
      level={props.showLevel === false ? undefined : level}
    />
  );
}

/** Image d'un ami : son avatar, sa photo (vérifiée, visible seulement entre amis) ou son initiale, selon son choix. */
export function FriendPic({
  friend,
  size,
  badge,
  ring,
  style,
}: {
  friend: { prenom?: string | null; pseudo?: string | null; photo?: string | null; color?: number | null; level?: number | null; picMode?: PicMode | null; memoji?: Memoji | null; portrait?: PortraitId | null; avatarPath?: string | null };
  size: number;
  badge?: boolean;
  ring?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const show = effectiveMode(friend.picMode, { photo: !!friend.photo, memoji: !!friend.memoji || !!friend.avatarPath || isPortrait(friend.portrait) });
  const uri = useRemotePhoto(show === 'photo' ? friend.photo : null);
  const avatarUri = useRemotePhoto(show === 'avatar' && !isPortrait(friend.portrait) ? friend.avatarPath : null);
  const name = friend.prenom || friend.pseudo || '';
  return (
    <ProfilePic
      uri={uri}
      hasPhoto={!!friend.photo}
      mode={friend.picMode}
      memoji={friend.memoji}
      portrait={friend.portrait}
      avatarUri={avatarUri}
      hasAvatarImage={!!friend.avatarPath}
      name={name}
      color={friend.color ?? colorFor(friend.pseudo ?? name)}
      level={friend.level ?? undefined}
      size={size}
      badge={badge}
      ring={ring}
      style={style}
    />
  );
}

const st = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center' },
  inner: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.bold },
  badge: { position: 'absolute', right: -2, bottom: -2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
});
