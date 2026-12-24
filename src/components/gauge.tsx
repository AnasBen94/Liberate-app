import { View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';

import { useCountUp } from '@/components/motion';
import { colors } from '@/theme';

/**
 * Jauge en blocs arrondis disposés sur un arc de 220° (du bas-gauche au bas-droite par le haut).
 * Les blocs remplis représentent la part atteinte ; au-delà de 100 %, ils passent en orange doux.
 */
export function SegmentGauge({
  value,
  size = 300,
  segments = 12,
  warnOver = true,
  children,
}: {
  value: number;
  size?: number;
  segments?: number;
  /** Passer l'objectif est un dépassement (calories, écran) : la jauge vire à l'orange. Sinon elle reste violette. */
  warnOver?: boolean;
  children?: React.ReactNode;
}) {
  const thick = size * 0.16;
  const r = size / 2 - thick / 2 - 4;
  const cx = size / 2;
  const cy = size / 2 + 6;
  const start = 200;
  const span = 220;
  const step = span / (segments - 1);
  const blockW = ((2 * Math.PI * r * step) / 360) * 0.8; // longueur d'arc par bloc, moins l'espace
  // Les blocs s'allument un par un à l'ouverture et quand la valeur change.
  const shown = useCountUp(Math.max(0, Math.min(1, value)), 900);
  const filled = Math.round(shown * segments);
  const over = warnOver && value > 1.02;
  const h = size * 0.86;

  return (
    <View style={{ width: size, height: h, alignItems: 'center' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.min(1, value) * 100) }}>
      <Svg width={size} height={h} viewBox={`0 0 ${size} ${h}`}>
        {Array.from({ length: segments }, (_, i) => {
          const deg = start - i * step;
          const a = (deg * Math.PI) / 180;
          const x = cx + r * Math.cos(a);
          const y = cy - r * Math.sin(a);
          const on = i < filled;
          const color = on ? (over ? colors.accent : colors.brand) : colors.ringTrack;
          return (
            <G key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(90 - deg).toFixed(2)})`}>
              <Rect x={-blockW / 2} y={-thick / 2} width={blockW} height={thick} rx={Math.min(blockW, thick) * 0.32} fill={color} opacity={on && !over ? 0.7 + (0.3 * i) / segments : 1} />
            </G>
          );
        })}
      </Svg>
      <View style={{ position: 'absolute', top: size * 0.3, left: 0, right: 0, alignItems: 'center' }}>{children}</View>
    </View>
  );
}
