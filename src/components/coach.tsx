import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Glass, glassShadow } from '@/components/glass';
import { tr } from '@/i18n/tr';
import { tap } from '@/lib/device';
import { colors, isDark } from '@/theme';

const logo = require('../../assets/brand/coach.webp');

// Le papillon du logo Liberate, avec son étoile évidée au centre.
const BUTTERFLY =
  'M0 -73C22 -118 70 -154 120 -154C166 -154 198 -122 198 -76C198 -28 164 20 112 31C134 44 147 70 147 94C147 132 118 161 81 161C45 161 14 136 0 103C-14 136 -45 161 -81 161C-118 161 -147 132 -147 94C-147 70 -134 44 -112 31C-164 20 -198 -28 -198 -76C-198 -122 -166 -154 -120 -154C-70 -154 -22 -118 0 -73Z' +
  'M0 -46C7 -9 21 5 60 13C21 21 8 36 0 74C-8 36 -21 21 -60 13C-21 5 -7 -9 0 -46Z';

/**
 * Logo du coach : le papillon de Liberate dans une bulle de verre (dessin source : assets/brand/coach.svg).
 * Purement visuel : c'est le texte à côté qui porte le nom. Pour le bouton qui flotte, voir `CoachButton`.
 */
export function CoachLogo({ size = 36 }: { size?: number }) {
  return <Image source={logo} style={{ width: size, height: size }} contentFit="contain" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}

/**
 * Le logo du coach en vrai verre : une bulle transparente qui flotte au-dessus de l'écran et ouvre la discussion.
 * Sur iOS 26, c'est le Liquid Glass d'Apple : il déforme ce qui défile dessous. À placer hors du ScrollView,
 * sinon il n'y a rien à voir au travers. Pas de teinte violette : elle cacherait le verre.
 */
export function CoachButton({ size = 56, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('Demander au coach')}
      onPress={() => {
        tap();
        router.push('/coach');
      }}
      style={[{ position: 'absolute', borderRadius: size / 2 }, glassShadow, style]}
    >
      <Glass interactive radius={size / 2} tail={size * 0.14} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size * 0.64} height={size * 0.64} viewBox="-205 -205 410 410">
          <Path d={BUTTERFLY} fill={isDark ? colors.white : colors.brand} fillRule="evenodd" />
        </Svg>
      </Glass>
    </Pressable>
  );
}
