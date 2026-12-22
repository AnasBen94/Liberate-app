import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

/** Le dégradé des quatre couleurs d'Anas (violet, corail, miel, menthe), en fond d'une carte. Texte `onPastel` dessus. */
export function Degrade() {
  return <Image source={require('../../assets/brand/degrade.webp')} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />;
}
