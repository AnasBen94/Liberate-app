import { BlurView } from 'expo-blur';
import { GlassContainer, GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

/** Vrai Liquid Glass d'Apple (iOS 26 et plus). Ailleurs, on l'imite avec flou, reflet et liseré lumineux. */
export const NATIVE_GLASS = Platform.OS === 'ios' && (() => {
  try {
    return isLiquidGlassAvailable();
  } catch {
    return false;
  }
})();

type Tone = 'light' | 'dark' | 'brand';

const FILL: Record<Tone, string> = {
  light: 'rgba(255,255,255,0.42)',
  dark: 'rgba(24,24,28,0.48)',
  brand: 'rgba(124,57,214,0.62)',
};
const FILL_CLEAR: Record<Tone, string> = {
  light: 'rgba(255,255,255,0.22)',
  dark: 'rgba(24,24,28,0.30)',
  brand: 'rgba(124,57,214,0.45)',
};
const TINT: Record<Tone, string | undefined> = {
  light: undefined,
  dark: 'rgba(20,20,24,0.35)',
  brand: 'rgba(124,57,214,0.55)',
};

/**
 * Surface en verre liquide.
 * - `tone` : verre clair (sur fond clair ou image), sombre (sur image claire) ou violet (actions principales).
 * - `clear` : verre plus transparent, pour les petites pastilles posées sur une image.
 * - `interactive` : sur iOS 26, le verre réagit au toucher (il gonfle et s'illumine).
 */
export function Glass({
  children,
  style,
  radius = 999,
  tone = 'light',
  clear = false,
  interactive = false,
  pointerEvents,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  tone?: Tone;
  clear?: boolean;
  interactive?: boolean;
  pointerEvents?: 'box-none' | 'none' | 'auto' | 'box-only';
}) {
  if (NATIVE_GLASS) {
    return (
      <GlassView
        pointerEvents={pointerEvents}
        glassEffectStyle={clear ? 'clear' : 'regular'}
        tintColor={TINT[tone]}
        colorScheme={tone === 'light' ? 'light' : 'dark'}
        isInteractive={interactive}
        style={[{ borderRadius: radius, overflow: 'hidden' }, style]}
      >
        {children}
      </GlassView>
    );
  }
  const dark = tone !== 'light';
  // Les calques de verre passent sous le contenu (zIndex -1) : sur le web, une icône SVG resterait sinon dessous.
  const layer = [StyleSheet.absoluteFill, { borderRadius: radius, zIndex: -1 }];
  return (
    <View pointerEvents={pointerEvents} style={[{ borderRadius: radius, overflow: 'hidden', zIndex: 0 }, style]}>
      {/* 1. flou de ce qui passe dessous */}
      <BlurView intensity={clear ? 18 : 36} tint={dark ? 'dark' : 'light'} style={layer} />
      {/* 2. teinte du verre */}
      <View pointerEvents="none" style={[layer, { backgroundColor: clear ? FILL_CLEAR[tone] : FILL[tone] }]} />
      {/* 3. reflet : la lumière arrive d'en haut à gauche */}
      <LinearGradient
        pointerEvents="none"
        colors={dark ? ['rgba(255,255,255,0.28)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0)'] : ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0)']}
        locations={[0, 0.45, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={layer}
      />
      {/* 4. lumière qui rebondit en bas, comme dans une goutte */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.35)']}
        start={{ x: 0.5, y: 0.55 }}
        end={{ x: 0.5, y: 1 }}
        style={layer}
      />
      {/* 5. liseré : plus lumineux en haut qu'en bas */}
      <View
        pointerEvents="none"
        style={[
          layer,
          {
            borderWidth: 1,
            borderTopColor: dark ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.95)',
            borderLeftColor: dark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.7)',
            borderRightColor: dark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.45)',
            borderBottomColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)',
          },
        ]}
      />
      {children}
    </View>
  );
}

/** Groupe d'éléments en verre : sur iOS 26, ils fusionnent comme des gouttes quand ils se rapprochent. */
export function GlassGroup({ children, spacing = 12, style }: { children: ReactNode; spacing?: number; style?: StyleProp<ViewStyle> }) {
  if (NATIVE_GLASS) {
    return (
      <GlassContainer spacing={spacing} style={style}>
        {children}
      </GlassContainer>
    );
  }
  return <View style={style}>{children}</View>;
}

/** Ombre douce sous un élément en verre (à mettre sur le parent, qui ne coupe pas les débords). */
export const glassShadow: ViewStyle = {
  shadowColor: colors.dark,
  shadowOpacity: 0.16,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 8,
};
