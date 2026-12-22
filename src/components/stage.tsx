import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

export type StageKind = 'oeuf' | 'chenille' | 'cocon' | 'jeune' | 'papillon' | 'legende';

/** Les 10 niveaux regroupés en 6 apparences : œuf, chenille, cocon, jeune papillon, papillon, légende. */
// Couleurs du personnage : un cran plus foncées que les aplats, pour rester visibles sur le violet clair.
const BODY = '#7F58E3';
const LIGHT = '#9E80F2';

export function stageKind(level: number): StageKind {
  if (level <= 1) return 'oeuf';
  if (level <= 4) return 'chenille';
  if (level <= 6) return 'cocon';
  if (level <= 8) return 'jeune';
  if (level <= 9) return 'papillon';
  return 'legende';
}

const GOLD = ['#FFE08A', '#F2B544', '#C9861A'];

/** Illustration vectorielle de l'étape de métamorphose (mêmes formes que le logo papillon). */
export function StageArt({ level, size = 160 }: { level: number; size?: number }) {
  const id = useId().replace(/:/g, '');
  const kind = stageKind(level);
  const wing = kind === 'legende' ? GOLD : kind === 'jeune' ? ['#D9C2F7', '#B98AF0', LIGHT] : ['#C9A2F7', LIGHT, BODY];

  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <RadialGradient id={`glow${id}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={kind === 'legende' ? '#FFD76A' : '#B98AF0'} stopOpacity={0.55} />
          <Stop offset="1" stopColor={kind === 'legende' ? '#FFD76A' : '#B98AF0'} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`w${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={wing[0]} />
          <Stop offset="0.5" stopColor={wing[1]} />
          <Stop offset="1" stopColor={wing[2]} />
        </LinearGradient>
        <LinearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F4ECFF" />
          <Stop offset="1" stopColor="#CDB4F2" />
        </LinearGradient>
      </Defs>
      <Circle cx="100" cy="100" r="96" fill={`url(#glow${id})`} />

      {kind === 'oeuf' ? (
        <G>
          <Ellipse cx="100" cy="168" rx="38" ry="7" fill="#000" opacity={0.12} />
          <Path d="M100 38 C 136 38 152 96 152 122 C 152 150 130 166 100 166 C 70 166 48 150 48 122 C 48 96 64 38 100 38 Z" fill={`url(#b${id})`} />
          <Circle cx="82" cy="104" r="7" fill={LIGHT} opacity={0.5} />
          <Circle cx="118" cy="128" r="9" fill={LIGHT} opacity={0.45} />
          <Circle cx="106" cy="84" r="5" fill={LIGHT} opacity={0.5} />
          <Path d="M70 76 C 74 62 84 52 94 48" stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.7} />
        </G>
      ) : null}

      {kind === 'chenille' ? (
        <G>
          <Path d="M28 150 C 70 130 130 130 172 150" stroke="#B9A2F2" strokeWidth={8} strokeLinecap="round" fill="none" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Circle key={i} cx={52 + i * 22} cy={128 - Math.sin((i / 4) * Math.PI) * 22} r={18 - i * 0.6} fill={i % 2 ? BODY : LIGHT} />
          ))}
          <Circle cx="150" cy="104" r="22" fill={BODY} />
          <Circle cx="143" cy="99" r="5" fill="#fff" />
          <Circle cx="158" cy="99" r="5" fill="#fff" />
          <Circle cx="144" cy="100" r="2.5" fill={colors.onPastel} />
          <Circle cx="159" cy="100" r="2.5" fill={colors.onPastel} />
          <Path d="M144 112 Q 151 117 158 112" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" fill="none" />
          <Path d="M142 84 L 134 64 M158 84 L 166 64" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
          <Circle cx="134" cy="62" r="4" fill={LIGHT} />
          <Circle cx="166" cy="62" r="4" fill={LIGHT} />
        </G>
      ) : null}

      {kind === 'cocon' ? (
        <G>
          <Path d="M40 34 L 160 34" stroke="#7A5AA8" strokeWidth={7} strokeLinecap="round" />
          <Path d="M100 34 L 100 52" stroke="#7A5AA8" strokeWidth={3} />
          <Path d="M100 50 C 132 54 140 104 128 136 C 120 158 108 172 100 176 C 92 172 80 158 72 136 C 60 104 68 54 100 50 Z" fill={`url(#w${id})`} />
          {[78, 98, 118, 138].map((y) => (
            <Path key={y} d={`M${74 + (y - 78) * 0.05} ${y} Q 100 ${y + 10} ${126 - (y - 78) * 0.05} ${y}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.45} />
          ))}
          <Path d="M84 66 C 86 60 92 56 98 55" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.7} />
        </G>
      ) : null}

      {kind === 'jeune' || kind === 'papillon' || kind === 'legende' ? (
        <G transform={kind === 'jeune' ? 'translate(100 100) scale(0.82) translate(-100 -100)' : undefined}>
          {[false, true].map((mirror) => (
            <G key={String(mirror)} transform={mirror ? 'translate(200 0) scale(-1 1)' : undefined}>
              <Path d="M98 96 C 80 46 34 30 24 58 C 16 82 34 108 96 108 Z" fill={`url(#w${id})`} />
              <Path d="M98 110 C 66 112 42 130 50 156 C 58 178 88 162 98 122 Z" fill={`url(#w${id})`} opacity={0.92} />
              <Circle cx="52" cy="66" r="9" fill="#fff" opacity={0.35} />
              <Circle cx="70" cy="140" r="6" fill="#fff" opacity={0.3} />
            </G>
          ))}
          <Rect x="94" y="78" width="12" height="70" rx="6" fill={colors.onPastel} />
          <Circle cx="100" cy="74" r="9" fill={colors.onPastel} />
          <Path d="M96 68 C 90 52 82 44 74 42 M104 68 C 110 52 118 44 126 42" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" fill="none" />
          {kind === 'legende'
            ? [
                [30, 30, 7],
                [172, 40, 5],
                [166, 168, 6],
                [34, 160, 4],
              ].map(([x, y, r], i) => (
                <Path key={i} d={`M${x} ${y - r * 2} L ${x + r * 0.5} ${y - r * 0.5} L ${x + r * 2} ${y} L ${x + r * 0.5} ${y + r * 0.5} L ${x} ${y + r * 2} L ${x - r * 0.5} ${y + r * 0.5} L ${x - r * 2} ${y} L ${x - r * 0.5} ${y - r * 0.5} Z`} fill={GOLD[1]} />
              ))
            : null}
        </G>
      ) : null}
    </Svg>
  );
}
