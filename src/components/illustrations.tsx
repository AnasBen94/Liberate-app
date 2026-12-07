import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

/** Dessins au trait (fond transparent, intérieur blanc). Proportions largeur / hauteur indiquées pour réserver la place. */
const STATIC = {
  eau: { src: require('../../assets/illustrations/eau.png'), ratio: 720 / 847 },
  repas: { src: require('../../assets/illustrations/repas.png'), ratio: 720 / 495 },
  sommeil: { src: require('../../assets/illustrations/sommeil.png'), ratio: 720 / 497 },
  muscle: { src: require('../../assets/illustrations/muscle.png'), ratio: 720 / 632 },
  meditation: { src: require('../../assets/illustrations/meditation.png'), ratio: 720 / 552 },
  focus: { src: require('../../assets/illustrations/focus.png'), ratio: 720 / 742 },
} as const;

export type IllusId = keyof typeof STATIC;

/** Fond pastel associé à chaque dessin (cartes de quêtes, en-têtes). */
export const ILLUS_BG: Record<IllusId, [string, string]> = {
  eau: ['#D9E9FF', '#F4F9FF'],
  repas: ['#FFE5D2', '#FFF8F1'],
  sommeil: ['#E2D6FF', '#F6F2FF'],
  muscle: ['#FFDCCF', '#FFF5F0'],
  meditation: ['#D8F1E6', '#F3FBF7'],
  focus: ['#DCE5FF', '#F4F7FF'],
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
  mood: 'meditation',
  humeur: 'meditation',
  learn: 'focus',
  apprendre: 'focus',
};

/** Hauteur d'affichage qui donne à chaque dessin à peu près la même présence visuelle. */
export const ILLUS_SCALE: Record<IllusId, number> = { eau: 1.28, repas: 1, sommeil: 1, muscle: 1.1, meditation: 1, focus: 1.22 };

/** Dessin pour un objectif perso, d'après son nom (méditation, lecture, sport, eau…). */
export function illusForLabel(label: string): IllusId | undefined {
  const l = label.toLowerCase();
  if (/médit|medit|respir|yoga|calme|souffl/.test(l)) return 'meditation';
  if (/lect|lire|livre|langue|révis|revis|étud|etud|\bcours\b|apprend|devoir/.test(l)) return 'focus';
  if (/eau|boire|hydrat/.test(l)) return 'eau';
  if (/repas|légume|legume|fruit|sucre|manger|cuisine/.test(l)) return 'repas';
  if (/dorm|sommeil|coucher|sieste/.test(l)) return 'sommeil';
  if (/sport|muscu|pompe|course|courir|marche|\bpas\b|vélo|velo|gym|abdo/.test(l)) return 'muscle';
  return undefined;
}

export function Illustration({ id, height, style, playing = true }: { id: IllusId; height: number; style?: StyleProp<ViewStyle>; playing?: boolean }) {
  const d = STATIC[id];
  const img = <Image source={d.src} style={{ height, width: height * d.ratio }} contentFit="contain" transition={200} accessible={false} />;
  // Le sportif « contracte » les biceps de temps en temps : petite pulsation, coupée une fois la quête faite.
  if (id === 'muscle') return <Flex style={style} playing={playing}>{img}</Flex>;
  return <View style={style}>{img}</View>;
}

function Flex({ children, style, playing }: { children: ReactNode; style?: StyleProp<ViewStyle>; playing: boolean }) {
  const s = useSharedValue(1);
  useEffect(() => {
    if (!playing) {
      s.value = withTiming(1);
      return;
    }
    s.value = withRepeat(
      withSequence(
        withDelay(900, withTiming(1.06, { duration: 220, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System })),
        withTiming(0.99, { duration: 160, reduceMotion: ReduceMotion.System }),
        withTiming(1.05, { duration: 160, reduceMotion: ReduceMotion.System }),
        withTiming(1, { duration: 380, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }),
      ),
      -1,
      false,
    );
  }, [playing, s]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - s.value) * 40 }, { scale: s.value }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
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
