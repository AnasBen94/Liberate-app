import { Easing, FadeInDown, FadeInRight, ReduceMotion } from 'react-native-reanimated';

/** Système de mouvement commun. Les animations respectent le réglage « mouvement réduit » du téléphone. */
export const duration = { fast: 150, base: 250, slow: 400 } as const;
export const spring = { damping: 18, stiffness: 180, mass: 1 } as const;
export const bouncy = { damping: 12, stiffness: 220, mass: 1 } as const;
export const easeOut = Easing.bezier(0.2, 0.8, 0.2, 1);

/** Apparition en cascade : chaque élément arrive un peu après le précédent. */
export const appear = (index = 0) =>
  FadeInDown.delay(Math.min(index, 10) * 60)
    .duration(420)
    .springify()
    .damping(spring.damping)
    .stiffness(spring.stiffness)
    .reduceMotion(ReduceMotion.System);

export const slideIn = () => FadeInRight.duration(320).easing(easeOut).reduceMotion(ReduceMotion.System);
