import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeInLeft, FadeInRight, ZoomIn, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph, type GlyphName } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { DICTS, LANGS, type Lang } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { tap } from '@/lib/device';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

/* Briques du premier lancement : mouvements, barre du haut, titres, boutons et choix de la langue. */

/** Courbes et durées du premier lancement (ms). */
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
export const MOTION = { press: 120, select: 200, enter: 320, screen: 420, shared: 550, stagger: 60 } as const;

// Animations prédéfinies (glissement de 25 px), créées une fois et réutilisées. Pas de valeurs
// initiales personnalisées : sur le web, Reanimated sort ensuite l'élément du flux.
const screenCache = new Map<string, ReturnType<typeof FadeInRight.duration>>();
const itemCache = new Map<number, ReturnType<typeof FadeInDown.delay>>();

/** Entrée d'un écran : glisse dans le sens de la navigation (inversé en arabe). */
export function screenEnter(dir: 1 | -1, rtl: boolean) {
  const fromRight = (dir === 1) !== rtl;
  const key = fromRight ? 'r' : 'l';
  let a = screenCache.get(key);
  if (!a) {
    a = (fromRight ? FadeInRight : FadeInLeft)
      .duration(MOTION.screen)
      .easing(EASE_OUT)
      .reduceMotion(ReduceMotion.System);
    screenCache.set(key, a);
  }
  return a;
}

/** Entrée d'un élément dans un écran, en cascade. */
export function itemEnter(i: number) {
  let a = itemCache.get(i);
  if (!a) {
    a = FadeInDown.delay(120 + i * MOTION.stagger)
      .duration(MOTION.enter)
      .easing(EASE_OUT)
      .reduceMotion(ReduceMotion.System);
    itemCache.set(i, a);
  }
  return a;
}

/** Apparition d'une coche ou d'un badge de sélection. */
export const selectEnter = ZoomIn.duration(MOTION.select).easing(EASE_OUT).reduceMotion(ReduceMotion.System);

/** Barre du haut : retour, progression discrète, « Passer » pour les étapes facultatives. */
export function TopBar({ onBack, progress, total, index, onSkip, light = false }: { onBack?: () => void; progress: number; total: number; index: number; onSkip?: () => void; light?: boolean }) {
  const { t, rtl } = useI18n();
  const w = useSharedValue(progress);
  useEffect(() => {
    w.value = withTiming(progress, { duration: MOTION.shared, easing: EASE_IN_OUT, reduceMotion: ReduceMotion.System });
  }, [progress, w]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, w.value)) * 100}%` }));
  const ink = light ? colors.onBrand : colors.ink;
  return (
    <View style={st.top}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={onBack} hitSlop={8} style={[st.round, light && st.roundLight]}>
          <View style={rtl ? { transform: [{ scaleX: -1 }] } : undefined}>
            <Glyph name="back" size={22} color={ink} />
          </View>
        </Pressable>
      ) : (
        <View style={st.round} />
      )}
      <View style={[st.track, light && { backgroundColor: 'rgba(255,255,255,0.28)' }]} accessibilityRole="progressbar" accessibilityLabel={t('stepOf', { n: index, total })}>
        <Animated.View style={[st.fill, light && { backgroundColor: colors.white }, fill]} />
      </View>
      {onSkip ? (
        <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8} style={st.skip}>
          <Text style={[st.skipText, { color: ink }]}>{t('skip')}</Text>
        </Pressable>
      ) : (
        <View style={st.skip} />
      )}
    </View>
  );
}

/** Titre d'étape (28–32 px) et une phrase d'explication. */
export function StepTitle({ title, text, center = false }: { title: string; text?: string; center?: boolean }) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={[st.title, center && { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[st.text, center && { textAlign: 'center' }]}>{text}</Text> : null}
    </View>
  );
}

/** Bouton principal pleine largeur, 58 px, qui rétrécit à 0,97 sous le doigt. */
export function PrimaryButton({ label, onPress, disabled, loading, tone = 'dark', icon }: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean; tone?: 'dark' | 'brand' | 'light'; icon?: GlyphName }) {
  const off = !!disabled && !loading;
  const bg = off ? colors.field : tone === 'brand' ? colors.brand : tone === 'light' ? colors.surface : colors.dark;
  const fg = off ? colors.muted : tone === 'light' ? colors.ink : colors.onBrand;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      scaleTo={0.97}
      style={[st.primary, { backgroundColor: bg }, loading && { opacity: 0.6 }]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[st.primaryText, { color: fg }]}>{label}</Text>}
      {icon && !loading ? <Glyph name={icon} size={20} color={fg} /> : null}
    </PressableScale>
  );
}

/** Action secondaire discrète (48 px de haut). */
export function TextButton({ label, onPress, color = colors.ink }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={st.link} hitSlop={4}>
      <Text style={[st.linkText, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** Bas d'écran : boutons au-dessus de la zone de sécurité. */
export function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[st.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>{children}</View>;
}

/** Puce de langue (le nom de la langue, dans cette langue). */
export function LanguageChip({ onPress, light = false }: { onPress: () => void; light?: boolean }) {
  const { t } = useI18n();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('chooseLanguage')} onPress={onPress} style={[st.langChip, light && st.langChipLight]} hitSlop={6}>
      <Glyph name="globe" size={16} color={light ? colors.onBrand : colors.ink} />
      <Text style={[st.langText, { color: light ? colors.onBrand : colors.ink }]}>{t('langName')}</Text>
    </Pressable>
  );
}

/** Feuille de choix de la langue : les dix langues, chacune écrite dans sa propre langue. */
export function LanguageSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { lang, t } = useI18n();
  const setLang = useApp((s) => s.setLang);
  const insets = useSafeAreaInsets();
  const pick = (l: Lang) => {
    tap();
    setLang(l);
    onClose();
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.scrim} onPress={onClose} accessibilityLabel={t('close')} />
      <View style={[st.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={st.handle} />
        <Text accessibilityRole="header" style={[st.title, { fontSize: 24, lineHeight: 30, marginBottom: 8 }]}>{t('chooseLanguage')}</Text>
        <ScrollView style={{ maxHeight: 460 }}>
          {LANGS.map((l) => {
            const on = l === lang;
            return (
              <Pressable key={l} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => pick(l)} style={[st.langRow, on && st.langRowOn]}>
                <Text style={[st.langRowText, { writingDirection: l === 'ar' ? 'rtl' : 'ltr' }]}>{DICTS[l].langName}</Text>
                {on ? <Glyph name="check" size={20} color={colors.accent} strokeWidth={2.6} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 56 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  roundLight: { backgroundColor: 'rgba(255,255,255,0.18)' },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.brand },
  skip: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: fonts.semibold, fontSize: 15 },
  title: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, color: colors.ink, letterSpacing: -0.4 },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  primary: { minHeight: 58, borderRadius: 20, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', paddingHorizontal: 20 },
  primaryText: { fontFamily: fonts.semibold, fontSize: 17 },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', paddingHorizontal: 12 },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, textDecorationLine: 'underline' },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 4 },
  langChip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface },
  langChipLight: { backgroundColor: 'rgba(255,255,255,0.18)' },
  langText: { fontFamily: fonts.semibold, fontSize: 14 },
  scrim: { flex: 1, backgroundColor: 'rgba(17,17,20,0.4)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.line, marginBottom: 14 },
  langRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderRadius: 16 },
  langRowOn: { backgroundColor: colors.brandSoft },
  langRowText: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
});
