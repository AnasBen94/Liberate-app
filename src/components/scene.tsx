import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/**
 * Illustrations de couverture, dessinées en SVG (aucune photo nécessaire).
 * Une scène par thème ; `shade` assombrit le bas pour poser du texte blanc par-dessus.
 * Les vraies photos (événements, lieux) les remplaceront quand les sources seront branchées.
 */
export type SceneKind =
  | 'nature' | 'sport' | 'culture' | 'food' | 'soiree' | 'atelier'
  | 'corps' | 'esprit' | 'liens' | 'fun';

const SKY: Record<SceneKind, [string, string]> = {
  nature: ['#6FB8CF', '#E6F2EF'],
  sport: ['#FF8A5B', '#FFD9B8'],
  culture: ['#2F4A8A', '#8EA8DD'],
  food: ['#F2B35E', '#FBE9CC'],
  soiree: ['#24163F', '#6A3E9E'],
  atelier: ['#EE9CB8', '#FCE6EE'],
  corps: ['#FF6F4F', '#FFC9B3'],
  esprit: ['#4C7DF0', '#CFDCFF'],
  liens: ['#D9488C', '#F8C6DD'],
  fun: ['#EFAE36', '#FCE8B5'],
};

export function Scene({ kind, style, shade = false, children }: { kind: SceneKind; style?: StyleProp<ViewStyle>; shade?: boolean; children?: React.ReactNode }) {
  const uid = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [a, b] = SKY[kind];
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: a }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
          <LinearGradient id={`${uid}d`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.45" stopColor="#000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.62" />
          </LinearGradient>
        </Defs>
        <Rect width="400" height="300" fill={`url(#${uid}s)`} />
        <Art kind={kind} />
        {shade ? <Rect width="400" height="300" fill={`url(#${uid}d)`} /> : null}
      </Svg>
      {children}
    </View>
  );
}

function Art({ kind }: { kind: SceneKind }) {
  switch (kind) {
    case 'nature':
      return (
        <G>
          <Circle cx="318" cy="70" r="26" fill="#FFF6D8" opacity={0.9} />
          <Path d="M0 190 L60 140 L110 170 L170 120 L240 168 L300 128 L400 175 V300 H0Z" fill="#A8C3CF" />
          <Path d="M40 300 L150 150 L190 168 L230 92 L262 118 L292 104 L400 260 V300Z" fill="#B95B3B" />
          <Path d="M230 92 L262 118 L292 104 L400 260 V300 H300 L262 170Z" fill="#6E3B33" />
          <Path d="M230 92 L246 108 L238 112 L252 122 L262 118Z" fill="#F7EDE6" />
          <Path d="M0 255 Q100 232 200 258 T400 250 V300 H0Z" fill="#3E6B4E" />
        </G>
      );
    case 'sport':
      return (
        <G>
          <Rect x="40" y="40" width="6" height="150" fill="#5A2E2A" />
          <Rect x="354" y="40" width="6" height="150" fill="#5A2E2A" />
          <Rect x="22" y="30" width="42" height="16" rx="4" fill="#FFF4D6" />
          <Rect x="336" y="30" width="42" height="16" rx="4" fill="#FFF4D6" />
          <Ellipse cx="200" cy="260" rx="240" ry="90" fill="#C8553D" />
          <Ellipse cx="200" cy="262" rx="200" ry="66" fill="none" stroke="#FFE7DA" strokeWidth={3} />
          <Ellipse cx="200" cy="264" rx="160" ry="44" fill="none" stroke="#FFE7DA" strokeWidth={3} />
          <Ellipse cx="200" cy="266" rx="118" ry="24" fill="#3F8F5A" />
        </G>
      );
    case 'culture':
      return (
        <G>
          <Rect x="0" y="230" width="400" height="70" fill="#1F2F5C" />
          <Rect x="48" y="70" width="110" height="140" rx="4" fill="#F4EDE1" />
          <Rect x="60" y="82" width="86" height="116" fill="#E2725B" />
          <Circle cx="103" cy="125" r="22" fill="#F6C177" />
          <Rect x="186" y="96" width="76" height="96" rx="4" fill="#F4EDE1" />
          <Rect x="196" y="106" width="56" height="76" fill="#5EA38F" />
          <Rect x="288" y="60" width="74" height="74" rx="4" fill="#F4EDE1" />
          <Rect x="298" y="70" width="54" height="54" fill="#E9B44C" />
          <Path d="M0 230 H400" stroke="#C9B99A" strokeWidth={3} />
        </G>
      );
    case 'food':
      return (
        <G>
          <Ellipse cx="200" cy="270" rx="260" ry="110" fill="#9C5B35" />
          <Ellipse cx="200" cy="262" rx="250" ry="100" fill="#B66D40" />
          <Circle cx="140" cy="220" r="62" fill="#FFFFFF" />
          <Circle cx="140" cy="220" r="44" fill="#F6E7D4" />
          <Circle cx="128" cy="212" r="16" fill="#E56B3F" />
          <Circle cx="152" cy="228" r="13" fill="#6BAA5A" />
          <Circle cx="290" cy="208" r="48" fill="#FFFFFF" />
          <Circle cx="290" cy="208" r="32" fill="#F2C14E" />
          <Rect x="212" y="160" width="10" height="90" rx="5" fill="#EFE3D3" />
        </G>
      );
    case 'soiree':
      return (
        <G>
          {[[40, 40], [90, 80], [150, 30], [250, 55], [370, 35], [330, 95]].map(([x, y], k) => (
            <Circle key={k} cx={x} cy={y} r={1.8} fill="#FFFFFF" opacity={0.8} />
          ))}
          <Circle cx="300" cy="70" r="28" fill="#F8E7B9" />
          <Circle cx="312" cy="62" r="24" fill="#3C2667" />
          <Path d="M0 300 V190 H40 V150 H80 V200 H120 V130 H170 V210 H210 V170 H250 V120 H300 V200 H340 V160 H400 V300Z" fill="#170F2A" />
          {[[52, 165], [92, 215], [132, 150], [140, 180], [222, 190], [262, 140], [270, 170], [352, 180]].map(([x, y], k) => (
            <Rect key={k} x={x} y={y} width={8} height={10} fill="#F7C75A" opacity={0.9} />
          ))}
        </G>
      );
    case 'atelier':
      return (
        <G>
          <Rect x="0" y="236" width="400" height="64" fill="#D98C9F" />
          <Path d="M100 236 C70 236 72 180 92 160 C80 150 84 130 100 130 C116 130 120 150 108 160 C128 180 130 236 100 236Z" fill="#C06A4A" />
          <Path d="M210 236 C170 236 168 168 200 150 L196 120 H224 L220 150 C252 168 250 236 210 236Z" fill="#E0A15A" />
          <Path d="M310 236 C290 236 286 196 300 186 C292 176 300 166 310 166 C320 166 328 176 320 186 C334 196 330 236 310 236Z" fill="#7C9C84" />
        </G>
      );
    case 'corps':
      return (
        <G>
          <Rect x="110" y="138" width="180" height="24" rx="12" fill="#2A1E1E" />
          <Rect x="78" y="100" width="34" height="100" rx="12" fill="#3A2A2A" />
          <Rect x="288" y="100" width="34" height="100" rx="12" fill="#3A2A2A" />
          <Rect x="52" y="118" width="28" height="64" rx="10" fill="#4B3636" />
          <Rect x="320" y="118" width="28" height="64" rx="10" fill="#4B3636" />
          <Path d="M0 250 Q200 220 400 250 V300 H0Z" fill="#E85A3C" />
        </G>
      );
    case 'esprit':
      return (
        <G>
          <Path d="M90 210 Q150 180 200 200 Q250 180 310 210 V120 Q250 92 200 112 Q150 92 90 120Z" fill="#FFFFFF" />
          <Path d="M200 112 V200" stroke="#B9C9F2" strokeWidth={3} />
          <Path d="M110 132 Q150 116 186 128 M110 152 Q150 136 186 148 M214 128 Q250 116 290 132 M214 148 Q250 136 290 152" stroke="#B9C9F2" strokeWidth={3} fill="none" />
          <Path d="M320 56 L326 72 L342 78 L326 84 L320 100 L314 84 L298 78 L314 72Z" fill="#FFFFFF" />
          <Path d="M70 60 L74 70 L84 74 L74 78 L70 88 L66 78 L56 74 L66 70Z" fill="#FFFFFF" opacity={0.8} />
        </G>
      );
    case 'liens':
      return (
        <G>
          <Circle cx="160" cy="130" r="34" fill="#7A2350" />
          <Path d="M100 260 C100 196 220 196 220 260Z" fill="#7A2350" />
          <Circle cx="240" cy="138" r="30" fill="#FFFFFF" />
          <Path d="M188 262 C188 206 292 206 292 262Z" fill="#FFFFFF" />
          <Path d="M300 70 C300 58 316 58 316 70 C316 58 332 58 332 70 C332 86 316 94 316 98 C316 94 300 86 300 70Z" fill="#FFFFFF" />
        </G>
      );
    case 'fun':
      return (
        <G>
          <Circle cx="300" cy="80" r="34" fill="#FFF7DF" />
          <Path d="M0 230 Q120 190 220 230 T400 220 V300 H0Z" fill="#E08E2B" />
          <Path d="M150 300 Q200 240 260 230" stroke="#FFF1CF" strokeWidth={10} fill="none" strokeLinecap="round" />
          <Rect x="70" y="110" width="120" height="64" rx="10" fill="#FFFFFF" />
          <Circle cx="70" cy="142" r="10" fill="#EFAE36" />
          <Circle cx="190" cy="142" r="10" fill="#EFAE36" />
          <Path d="M100 132 H160 M100 150 H140" stroke="#EFAE36" strokeWidth={5} strokeLinecap="round" />
        </G>
      );
  }
}
