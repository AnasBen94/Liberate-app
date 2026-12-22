import { BlurView } from 'expo-blur';
import { GlassContainer, GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, isDark } from '@/theme';

/** Vrai Liquid Glass d'Apple (iOS 26 et plus). Ailleurs, on l'imite : flou fort, reflets, liseré qui réfracte. */
export const NATIVE_GLASS =
  Platform.OS === 'ios' &&
  (() => {
    try {
      return isLiquidGlassAvailable();
    } catch {
      return false;
    }
  })();

type Tone = 'light' | 'dark' | 'brand';

// Teinte du verre. Volontairement légère : c'est le flou et les reflets qui font la matière.
const FILL: Record<Tone, string> = {
  light: isDark ? 'rgba(64,50,118,0.50)' : 'rgba(233,225,254,0.62)',
  dark: 'rgba(18,18,24,0.42)',
  brand: 'rgba(169,141,250,0.92)',
};
const FILL_CLEAR: Record<Tone, string> = {
  light: isDark ? 'rgba(64,50,118,0.34)' : 'rgba(233,225,254,0.34)',
  dark: 'rgba(18,18,24,0.26)',
  brand: 'rgba(169,141,250,0.62)',
};
const TINT: Record<Tone, string | undefined> = {
  light: undefined,
  dark: 'rgba(20,20,24,0.35)',
  brand: 'rgba(169,141,250,0.75)',
};

/**
 * Surface en verre liquide.
 * - `tone` : verre clair, sombre (sur image claire) ou violet (actions principales).
 * - `clear` : verre plus transparent, pour les petites pastilles posées sur une image.
 * - `tail` : rayon du coin en bas à gauche, pour une forme de bulle de discussion.
 * - `interactive` : sur iOS 26, le verre réagit au toucher (il gonfle et s'illumine).
 */
export function Glass({
  children,
  style,
  radius = 999,
  tail = radius,
  tone = 'light',
  clear = false,
  interactive = false,
  pointerEvents,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  tail?: number;
  tone?: Tone;
  clear?: boolean;
  interactive?: boolean;
  pointerEvents?: 'box-none' | 'none' | 'auto' | 'box-only';
}) {
  const shape: ViewStyle = { borderRadius: radius, borderBottomLeftRadius: tail };
  if (NATIVE_GLASS) {
    return (
      <GlassView
        pointerEvents={pointerEvents}
        glassEffectStyle={clear ? 'clear' : 'regular'}
        tintColor={TINT[tone]}
        colorScheme={tone === 'light' && !isDark ? 'light' : 'dark'}
        isInteractive={interactive}
        style={[shape, { overflow: 'hidden' }, style]}
      >
        {children}
      </GlassView>
    );
  }
  const dark = isDark || tone !== 'light';
  // En sombre, les reflets restent discrets : sinon chaque carte brille comme une lampe.
  const calm = isDark && tone === 'light';
  // Les calques passent sous le contenu (zIndex -1) : sur le web, une icône SVG resterait sinon dessous.
  const layer = [StyleSheet.absoluteFill, shape, { zIndex: -1 }];
  const inset = 1.5;
  return (
    <View pointerEvents={pointerEvents} style={[shape, { overflow: 'hidden', zIndex: 0 }, style]}>
      {/* 1. flou fort et saturé de ce qui passe dessous */}
      <BlurView intensity={clear ? 60 : 100} tint={isDark ? 'dark' : 'default'} style={layer} />
      {/* 2. teinte du verre */}
      <View pointerEvents="none" style={[layer, { backgroundColor: clear ? FILL_CLEAR[tone] : FILL[tone] }]} />
      {/* 3. bande de lumière en haut : le verre est épais et bombé */}
      <LinearGradient
        pointerEvents="none"
        colors={calm ? ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0)'] : dark ? ['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)'] : ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
        locations={[0, 0.24, 0.58]}
        style={layer}
      />
      {/* 4. reflet en biais, comme une fenêtre qui se reflète */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', calm ? 'rgba(255,255,255,0.03)' : dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
        locations={[0.28, 0.42, 0.56]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={layer}
      />
      {/* 5. lumière concentrée en bas : la goutte agit comme une lentille */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', calm ? 'rgba(255,255,255,0.04)' : dark ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.6)']}
        start={{ x: 0.5, y: 0.5 }}
        end={{ x: 0.5, y: 1 }}
        style={layer}
      />
      {/* 6. liseré extérieur : très lumineux en haut, plus discret en bas */}
      <View
        pointerEvents="none"
        style={[
          layer,
          {
            borderWidth: 1.5,
            borderTopColor: calm ? 'rgba(255,255,255,0.22)' : dark ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,1)',
            borderLeftColor: calm ? 'rgba(255,255,255,0.14)' : dark ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.9)',
            borderRightColor: calm ? 'rgba(255,255,255,0.10)' : dark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.6)',
            borderBottomColor: calm ? 'rgba(255,255,255,0.08)' : dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.75)',
          },
        ]}
      />
      {/* 7. liseré intérieur teinté : la lumière se décompose sur le bord (réfraction) */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            zIndex: -1,
            top: inset,
            left: inset,
            right: inset,
            bottom: inset,
            borderRadius: Math.max(0, radius - inset),
            borderBottomLeftRadius: Math.max(0, tail - inset),
            borderWidth: 1,
            borderTopColor: dark ? 'rgba(167,98,245,0.45)' : 'rgba(167,98,245,0.28)',
            borderLeftColor: dark ? 'rgba(61,123,255,0.30)' : 'rgba(61,123,255,0.16)',
            borderRightColor: dark ? 'rgba(232,63,138,0.30)' : 'rgba(232,63,138,0.16)',
            borderBottomColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(124,57,214,0.12)',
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
  shadowColor: colors.brand,
  shadowOpacity: 0.14,
  shadowRadius: 22,
  shadowOffset: { width: 0, height: 10 },
  elevation: 6,
};

const fill: ViewStyle = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 };

/** Fond en verre à poser en premier enfant d'un bouton ou d'une carte : le parent garde sa mise en page. */
export function GlassBg({ radius = 999, tone = 'light', clear = false }: { radius?: number; tone?: Tone; clear?: boolean }) {
  return <Glass radius={radius} tone={tone} clear={clear} pointerEvents="none" style={fill} />;
}

/** À ajouter au style du parent d'un GlassBg : fond transparent, et un empilement propre au-dessus du verre. */
export const glassHost: ViewStyle = { backgroundColor: 'transparent', zIndex: 0 };
