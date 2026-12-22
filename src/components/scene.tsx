import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/**
 * Illustrations de couverture, dessinées en SVG (aucune photo nécessaire).
 * Une scène par thème ; `shade` assombrit le dessin pour poser du texte blanc par-dessus.
 * Les vraies photos (événements, lieux) les remplaceront quand les sources seront branchées.
 */
export type SceneKind =
  | 'nature' | 'sport' | 'culture' | 'food' | 'soiree' | 'atelier'
  | 'corps' | 'esprit' | 'liens' | 'fun';

const SKY: Record<SceneKind, [string, string]> = {
  nature: ['#957BC3', '#ECE6F2'],
  sport: ['#A96EEC', '#DAC0F7'],
  culture: ['#533A7F', '#AE98D3'],
  food: ['#A470E0', '#E2D2F5'],
  soiree: ['#25173E', '#62409C'],
  atelier: ['#C29EEC', '#F0E7FB'],
  corps: ['#A364EA', '#D7BCF6'],
  esprit: ['#8D5FDD', '#E2D5F9'],
  liens: ['#8C4CD5', '#DDC7F7'],
  fun: ['#8E4DD8', '#D7BDF4'],
};

export function Scene({ kind, style, shade = false, children }: { kind: SceneKind; style?: StyleProp<ViewStyle>; shade?: boolean; children?: React.ReactNode }) {
  const [a, b] = SKY[kind];
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: a }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Rect width="400" height="300" fill={b} />
        <Art kind={kind} />
        {shade ? <Rect width="400" height="300" fill="#21174A" opacity={0.42} /> : null}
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
          <Circle cx="318" cy="70" r="26" fill="#EBDDFA" opacity={0.9} />
          <Path d="M0 190 L60 140 L110 170 L170 120 L240 168 L300 128 L400 175 V300 H0Z" fill="#B6A7D0" />
          <Path d="M40 300 L150 150 L190 168 L230 92 L262 118 L292 104 L400 260 V300Z" fill="#774AAA" />
          <Path d="M230 92 L262 118 L292 104 L400 260 V300 H300 L262 170Z" fill="#4F3869" />
          <Path d="M230 92 L246 108 L238 112 L252 122 L262 118Z" fill="#EEE8F5" />
          <Path d="M0 255 Q100 232 200 258 T400 250 V300 H0Z" fill="#523B6D" />
        </G>
      );
    case 'sport':
      return (
        <G>
          <Rect x="40" y="40" width="6" height="150" fill="#412E56" />
          <Rect x="354" y="40" width="6" height="150" fill="#412E56" />
          <Rect x="22" y="30" width="42" height="16" rx="4" fill="#E9DBFA" />
          <Rect x="336" y="30" width="42" height="16" rx="4" fill="#E9DBFA" />
          <Ellipse cx="200" cy="260" rx="240" ry="90" fill="#7F4EB7" />
          <Ellipse cx="200" cy="262" rx="200" ry="66" fill="none" stroke="#ECDFFA" strokeWidth={3} />
          <Ellipse cx="200" cy="264" rx="160" ry="44" fill="none" stroke="#ECDFFA" strokeWidth={3} />
          <Ellipse cx="200" cy="266" rx="118" ry="24" fill="#654886" />
        </G>
      );
    case 'culture':
      return (
        <G>
          <Rect x="0" y="230" width="400" height="70" fill="#372655" />
          <Rect x="48" y="70" width="110" height="140" rx="4" fill="#EAE3F2" />
          <Rect x="60" y="82" width="86" height="116" fill="#9B6CD1" />
          <Circle cx="103" cy="125" r="22" fill="#B387E6" />
          <Rect x="186" y="96" width="76" height="96" rx="4" fill="#EAE3F2" />
          <Rect x="196" y="106" width="56" height="76" fill="#7E5BA6" />
          <Rect x="288" y="60" width="74" height="74" rx="4" fill="#EAE3F2" />
          <Rect x="298" y="70" width="54" height="54" fill="#975FD6" />
          <Path d="M0 230 H400" stroke="#B09AC9" strokeWidth={3} />
        </G>
      );
    case 'food':
      return (
        <G>
          <Ellipse cx="200" cy="270" rx="260" ry="110" fill="#664190" />
          <Ellipse cx="200" cy="262" rx="250" ry="100" fill="#784EA8" />
          <Circle cx="140" cy="220" r="62" fill="#FFFFFF" />
          <Circle cx="140" cy="220" r="44" fill="#E4D8F2" />
          <Circle cx="128" cy="212" r="16" fill="#8E53D1" />
          <Circle cx="152" cy="228" r="13" fill="#7F5CA8" />
          <Circle cx="290" cy="208" r="48" fill="#FFFFFF" />
          <Circle cx="290" cy="208" r="32" fill="#9C61DF" />
          <Rect x="212" y="160" width="10" height="90" rx="5" fill="#E0D7EB" />
        </G>
      );
    case 'soiree':
      return (
        <G>
          {[[40, 40], [90, 80], [150, 30], [250, 55], [370, 35], [330, 95]].map(([x, y], k) => (
            <Circle key={k} cx={x} cy={y} r={1.8} fill="#FFFFFF" opacity={0.8} />
          ))}
          <Circle cx="300" cy="70" r="28" fill="#D7C0F1" />
          <Circle cx="312" cy="62" r="24" fill="#3E2865" />
          <Path d="M0 300 V190 H40 V150 H80 V200 H120 V130 H170 V210 H210 V170 H250 V120 H300 V200 H340 V160 H400 V300Z" fill="#191029" />
          {[[52, 165], [92, 215], [132, 150], [140, 180], [222, 190], [262, 140], [270, 170], [352, 180]].map(([x, y], k) => (
            <Rect key={k} x={x} y={y} width={8} height={10} fill="#A56DE4" opacity={0.9} />
          ))}
        </G>
      );
    case 'atelier':
      return (
        <G>
          <Rect x="0" y="236" width="400" height="64" fill="#B196CF" />
          <Path d="M100 236 C70 236 72 180 92 160 C80 150 84 130 100 130 C116 130 120 150 108 160 C128 180 130 236 100 236Z" fill="#8258B2" />
          <Path d="M210 236 C170 236 168 168 200 150 L196 120 H224 L220 150 C252 168 250 236 210 236Z" fill="#9A6AD0" />
          <Path d="M310 236 C290 236 286 196 300 186 C292 176 300 166 310 166 C320 166 328 176 320 186 C334 196 330 236 310 236Z" fill="#8A6AAF" />
        </G>
      );
    case 'corps':
      return (
        <G>
          <Rect x="110" y="138" width="180" height="24" rx="12" fill="#23192F" />
          <Rect x="78" y="100" width="34" height="100" rx="12" fill="#312341" />
          <Rect x="288" y="100" width="34" height="100" rx="12" fill="#312341" />
          <Rect x="52" y="118" width="28" height="64" rx="10" fill="#3F2D54" />
          <Rect x="320" y="118" width="28" height="64" rx="10" fill="#3F2D54" />
          <Path d="M0 250 Q200 220 400 250 V300 H0Z" fill="#8E50D4" />
        </G>
      );
    case 'esprit':
      return (
        <G>
          <Path d="M90 210 Q150 180 200 200 Q250 180 310 210 V120 Q250 92 200 112 Q150 92 90 120Z" fill="#FFFFFF" />
          <Path d="M200 112 V200" stroke="#D0C0EB" strokeWidth={3} />
          <Path d="M110 132 Q150 116 186 128 M110 152 Q150 136 186 148 M214 128 Q250 116 290 132 M214 148 Q250 136 290 152" stroke="#D0C0EB" strokeWidth={3} fill="none" />
          <Path d="M320 56 L326 72 L342 78 L326 84 L320 100 L314 84 L298 78 L314 72Z" fill="#FFFFFF" />
          <Path d="M70 60 L74 70 L84 74 L74 78 L70 88 L66 78 L56 74 L66 70Z" fill="#FFFFFF" opacity={0.8} />
        </G>
      );
    case 'liens':
      return (
        <G>
          <Circle cx="160" cy="130" r="34" fill="#4C2578" />
          <Path d="M100 260 C100 196 220 196 220 260Z" fill="#4C2578" />
          <Circle cx="240" cy="138" r="30" fill="#FFFFFF" />
          <Path d="M188 262 C188 206 292 206 292 262Z" fill="#FFFFFF" />
          <Path d="M300 70 C300 58 316 58 316 70 C316 58 332 58 332 70 C332 86 316 94 316 98 C316 94 300 86 300 70Z" fill="#FFFFFF" />
        </G>
      );
    case 'fun':
      return (
        <G>
          <Circle cx="300" cy="80" r="34" fill="#EEE3FB" />
          <Path d="M0 230 Q120 190 220 230 T400 220 V300 H0Z" fill="#8141CA" />
          <Path d="M150 300 Q200 240 260 230" stroke="#E6D5F9" strokeWidth={10} fill="none" strokeLinecap="round" />
          <Rect x="70" y="110" width="120" height="64" rx="10" fill="#FFFFFF" />
          <Circle cx="70" cy="142" r="10" fill="#8E4DD8" />
          <Circle cx="190" cy="142" r="10" fill="#8E4DD8" />
          <Path d="M100 132 H160 M100 150 H140" stroke="#8E4DD8" strokeWidth={5} strokeLinecap="round" />
        </G>
      );
  }
}
