import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Glyph } from '@/components/brand';
import { fmtDuration, type Media, type MediaBucket, type SocialApi } from '@/lib/social';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

/** Résout une image ou un son stocké (lien signé) ou local. */
export function useMediaUrl(api: SocialApi | null, bucket: MediaBucket, media: Media | null) {
  const [url, setUrl] = useState<Media | null>(media != null && typeof media !== 'string' ? media : null);
  useEffect(() => {
    let alive = true;
    if (!api || media == null) return;
    api
      .mediaUrl(bucket, media)
      .then((u) => alive && setUrl(u))
      .catch(() => alive && setUrl(null));
    return () => {
      alive = false;
    };
  }, [api, bucket, media]);
  return url;
}

const source = (m: Media) => (typeof m === 'string' ? { uri: m } : m);

export function MediaImage({
  api,
  bucket,
  media,
  style,
  label,
}: {
  api: SocialApi | null;
  bucket: MediaBucket;
  media: Media;
  style: StyleProp<ViewStyle>;
  label: string;
}) {
  const url = useMediaUrl(api, bucket, media);
  return (
    <View style={[style, { backgroundColor: colors.field, overflow: 'hidden' }]} accessibilityRole="image" accessibilityLabel={label}>
      {url != null ? <Image source={source(url)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <ActivityIndicator style={{ flex: 1 }} color={colors.muted} />}
    </View>
  );
}

/** Photo à l'appareil, sans galerie (comme BeReal : ce qui se passe maintenant). */
export async function takePhoto(facing: 'back' | 'front'): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync().catch(() => null);
  if (perm && !perm.granted) return null;
  const r = await ImagePicker.launchCameraAsync({
    mediaTypes: 'images',
    cameraType: facing === 'front' ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
    quality: 0.6,
    allowsEditing: false,
    exif: false,
  }).catch(() => null);
  if (!r || r.canceled || !r.assets?.length) return null;
  return r.assets[0].uri;
}

/** Note vocale : lecture, pause et durée. */
export function VoiceBubble({ api, media, durationMs, mine }: { api: SocialApi | null; media: Media; durationMs: number | null; mine: boolean }) {
  const url = useMediaUrl(api, 'chat', media);
  const player = useAudioPlayer(url == null ? null : source(url));
  const status = useAudioPlayerStatus(player);
  const playing = status.playing;
  const total = durationMs ?? Math.round((status.duration || 0) * 1000);
  const pos = Math.round((status.currentTime || 0) * 1000);
  const ink = mine ? colors.onBrand : colors.ink;
  return (
    <View style={st.voice}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? tr('Mettre en pause la note vocale') : tr('Écouter la note vocale, {0}', fmtDuration(total))}
        disabled={url == null}
        onPress={() => {
          if (playing) player.pause();
          else {
            if (status.didJustFinish || (status.duration && status.currentTime >= status.duration)) void player.seekTo(0);
            player.play();
          }
        }}
        style={[st.play, { backgroundColor: mine ? 'rgba(255,255,255,0.2)' : colors.brandSoft }]}
      >
        <Glyph name={playing ? 'pause' : 'play'} size={18} color={mine ? colors.onBrand : colors.accent} />
      </Pressable>
      <View style={st.wave} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: 18 }, (_, i) => {
          const h = 6 + ((i * 37) % 17);
          const on = total > 0 && i / 18 < pos / total;
          return <View key={i} style={{ width: 3, height: h, borderRadius: 2, backgroundColor: ink, opacity: on ? 1 : 0.35 }} />;
        })}
      </View>
      <Text style={[st.voiceTime, { color: ink }]}>{fmtDuration(playing ? pos : total)}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  voice: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 200 },
  play: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  wave: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2 },
  voiceTime: { fontFamily: fonts.medium, fontSize: 13, minWidth: 34, textAlign: 'right' },
});
