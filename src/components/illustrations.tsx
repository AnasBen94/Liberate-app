import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

/** Dessins au trait (fond transparent, intérieur blanc). Proportions largeur / hauteur indiquées pour réserver la place. */
const STATIC = {
  eau: { src: require('../../assets/illustrations/eau.png'), ratio: 720 / 847 },
  repas: { src: require('../../assets/illustrations/repas.png'), ratio: 720 / 495 },
  sommeil: { src: require('../../assets/illustrations/sommeil.png'), ratio: 720 / 497 },
} as const;
const STRIP = require('../../assets/illustrations/muscle-strip.png');
const FRAMES = 9;
const FRAME_RATIO = 182 / 240;

export type IllusId = keyof typeof STATIC | 'muscle';

/** Fond pastel associé à chaque dessin (cartes de quêtes, en-têtes). */
export const ILLUS_BG: Record<IllusId, [string, string]> = {
  eau: ['#D9E9FF', '#F4F9FF'],
  repas: ['#FFE5D2', '#FFF8F1'],
  sommeil: ['#E2D6FF', '#F6F2FF'],
  muscle: ['#FFDCCF', '#FFF5F0'],
};

/** Quel dessin pour quelle quête ou quel suivi du journal. */
export const ILLUS_FOR: Record<string, IllusId> = {
  gym: 'muscle',
  salle: 'muscle',
  meal: 'repas',
  calories: 'repas',
  sleep: 'sommeil',
  sommeil: 'sommeil',
  eau: 'eau',
};

export function Illustration({ id, height, style, playing = true }: { id: IllusId; height: number; style?: StyleProp<ViewStyle>; playing?: boolean }) {
  if (id === 'muscle') return <MuscleFlex height={height} style={style} playing={playing} />;
  const d = STATIC[id];
  return <Image source={d.src} style={[{ height, width: height * d.ratio }, style as object]} contentFit="contain" transition={200} accessible={false} />;
}

/**
 * Animation image par image (9 dessins) : le personnage gonfle les biceps puis se relâche.
 * Une seule image en bande, qu'on fait défiler derrière une fenêtre : rien n'est recalculé côté React.
 */
export function MuscleFlex({ height, style, playing = true }: { height: number; style?: StyleProp<ViewStyle>; playing?: boolean }) {
  const w = height * FRAME_RATIO;
  const t = useSharedValue(0);
  useEffect(() => {
    if (!playing) {
      t.value = 0;
      return;
    }
    // 12 pas pour 9 images : la dernière reste affichée un instant avant de recommencer.
    t.value = withRepeat(withTiming(12, { duration: 1500, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1, false);
  }, [playing, t]);
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.min(FRAMES - 1, Math.floor(t.value)) * w }] }));
  return (
    <View style={[{ width: w, height, overflow: 'hidden' }, style]} accessible={false}>
      <Animated.View style={[{ width: w * FRAMES, height }, strip]}>
        <Image source={STRIP} style={{ width: w * FRAMES, height }} contentFit="fill" />
      </Animated.View>
    </View>
  );
}

/** Fond pastel en dégradé pour un dessin, avec un halo blanc derrière le personnage. */
export function IllusBackdrop({ id, style, children }: { id: IllusId; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const [a, b] = ILLUS_BG[id];
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={st.halo} />
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  halo: { position: 'absolute', width: '90%', aspectRatio: 1, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.55)', top: '8%', alignSelf: 'center' },
});
