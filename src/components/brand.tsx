import { Image } from 'expo-image';
import { View, type ColorValue } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors } from '@/theme';

const icon = require('../../assets/brand/icon-512.png');
const wordmark = require('../../assets/brand/wordmark.png');

export function AppIcon({ size = 44 }: { size?: number }) {
  return <Image source={icon} style={{ width: size, height: size, borderRadius: size * 0.23 }} contentFit="cover" accessibilityLabel="Liberate" />;
}

/** Le wordmark est noir sur transparent ; tintColor permet de le passer en blanc si besoin. */
export function Wordmark({ height = 40, color = colors.ink }: { height?: number; color?: string }) {
  return (
    <Image
      source={wordmark}
      style={{ height, width: (height * 571) / 120 }}
      contentFit="contain"
      tintColor={color}
      accessibilityLabel="Liberate"
    />
  );
}

/** Anneau de progression du niveau. */
export function Ring({ size = 128, stroke = 10, value, children }: { size?: number; stroke?: number; value: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.brandLight} />
            <Stop offset="1" stopColor={colors.brand} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.ringTrack} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#ring)"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

/** Pictogrammes simples, tracés à la main pour rester légers. */
export function Glyph({ name, size = 24, color: colorProp = colors.ink }: { name: 'today' | 'journal' | 'progress' | 'profile' | 'flame' | 'spark' | 'check' | 'back' | 'plus' | 'lock' | 'pin' | 'search' | 'scan'; size?: number; color?: ColorValue }) {
  const color = typeof colorProp === 'string' ? colorProp : colors.ink;
  const p = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'today' && <Path d="M12 3 L13.8 9.6 L20.5 12 L13.8 14.4 L12 21 L10.2 14.4 L3.5 12 L10.2 9.6 Z" {...p} />}
      {name === 'journal' && <Path d="M6 4h12v16H6z M9 9h6 M9 13h6 M9 17h3" {...p} />}
      {name === 'progress' && <Path d="M5 20V12 M10 20V6 M15 20V10 M20 20V14" {...p} strokeWidth={2.4} />}
      {name === 'profile' && <Path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5" {...p} />}
      {name === 'flame' && <Path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 1-2 1-5 1-7z" fill={color} />}
      {name === 'spark' && <Path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" fill={color} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} strokeWidth={3} />}
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...p} strokeWidth={2.6} />}
      {name === 'plus' && <Path d="M12 5v14 M5 12h14" {...p} strokeWidth={2.4} />}
      {name === 'lock' && <Path d="M7 11V8a5 5 0 0 1 10 0v3 M5 11h14v10H5z" {...p} />}
      {name === 'pin' && <Path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" {...p} />}
      {name === 'search' && <Path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4" {...p} />}
      {name === 'scan' && <Path d="M4 8V6a2 2 0 0 1 2-2h2 M16 4h2a2 2 0 0 1 2 2v2 M20 16v2a2 2 0 0 1-2 2h-2 M8 20H6a2 2 0 0 1-2-2v-2 M7 12h10" {...p} strokeWidth={2.2} />}
    </Svg>
  );
}

/** Pictogrammes des badges (blancs sur pastille de couleur). */
export function BadgeGlyph({ id, size = 17 }: { id: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {id === 'flamme' && <Path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 1-2 1-5 1-7z" fill="#fff" />}
      {id === 'eclair' && <Path d="M13 2 5 14h6l-1 8 8-12h-6z" fill="#fff" />}
      {id === 'coeur' && <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#fff" />}
      {id === 'papillon-dore' && (
        <Path d="M8 5a4 4 0 1 0 3.5 6A3 3 0 1 0 9.5 18 3 3 0 0 0 12 13a3 3 0 0 0 2.5 5 3 3 0 1 0-2-7A4 4 0 1 0 16 5c-2 0-3.5 2-4 4-.5-2-2-4-4-4z" fill="#fff" />
      )}
    </Svg>
  );
}
