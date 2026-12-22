import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

export type NativeTabItem = { key: string; label: string; symbol: string };

type Props = {
  items: NativeTabItem[];
  selectedIndex: number;
  tint?: string;
  ink?: string;
  onSelect: (e: { nativeEvent: { index: number } }) => void;
  style?: StyleProp<ViewStyle>;
};

// Barre native (SwiftUI) : seulement sur iOS, dans un build qui contient le module (pas dans Expo Go ni sur le web).
const native = Platform.OS === 'ios' ? requireOptionalNativeModule<{ liquidGlass: boolean }>('LiberateTabBar') : null;

export const nativeTabBarAvailable = !!native;
/** Vrai Liquid Glass (iOS 26 et plus, build fait avec Xcode 26). */
export const nativeLiquidGlass = !!native?.liquidGlass;

export const NativeTabBar: React.ComponentType<Props> | null = native ? requireNativeView<Props>('LiberateTabBar') : null;
