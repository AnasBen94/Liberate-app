import { Image } from 'expo-image';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { isDark, pastel } from '@/theme';

/** Scènes à plat du journal, des repas et de l'accueil (voir scripts/avatar-pack/scenes.py). Proportions largeur / hauteur indiquées pour réserver la place. */
const STATIC = {
  eau: { src: require('../../assets/scenes/eau.webp'), ratio: 504 / 418 },
  repas: { src: require('../../assets/scenes/repas.webp'), ratio: 504 / 405 },
  sommeil: { src: require('../../assets/scenes/lune.webp'), ratio: 484 / 453 },
  muscle: { src: require('../../assets/scenes/salle.webp'), ratio: 504 / 466 },
  meditation: { src: require('../../assets/scenes/zen.webp'), ratio: 531 / 458 },
  focus: { src: require('../../assets/scenes/cible.webp'), ratio: 504 / 428 },
} as const;

export type IllusId = keyof typeof STATIC;

/** Fond uni associé à chaque dessin (en-têtes, suivis du journal). */
export const ILLUS_BG: Record<IllusId, string> = {
  eau: pastel.iris,
  repas: pastel.lilas,
  sommeil: pastel.lavender,
  muscle: pastel.mauve,
  meditation: pastel.lavender,
  focus: pastel.iris,
};

/** Hauteur d'affichage qui donne à chaque dessin à peu près la même présence visuelle. */
export const ILLUS_SCALE: Record<IllusId, number> = { eau: 1.1, repas: 1, sommeil: 1.1, muscle: 1.05, meditation: 1.05, focus: 1.1 };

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

/** Fond uni pour un dessin, avec un disque clair derrière. Aucun dégradé. */
export function IllusBackdrop({ id, tint, style, children }: { id?: IllusId; tint?: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: tint ?? ILLUS_BG[id ?? 'focus'] }, style]}>
      <View pointerEvents="none" style={st.halo} />
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  halo: { position: 'absolute', width: '90%', aspectRatio: 1, borderRadius: 999, backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.38)', top: '8%', alignSelf: 'center' },
});
