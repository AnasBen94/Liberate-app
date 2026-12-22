import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { Ring } from '@/components/brand';
import { Confetti, FloatingXp } from '@/components/celebrate';
import { Glass } from '@/components/glass';
import { IllusBackdrop, Illustration, type IllusId } from '@/components/illustrations';
import { SwipeToConfirm } from '@/components/swipe';
import { useI18n } from '@/i18n/useI18n';
import { success } from '@/lib/device';
import { colors, domains, fonts, type DomainId } from '@/theme';

import { DOMAIN_KEY } from './content';
import { EASE_OUT, MOTION } from './kit';

/* Illustrations du premier lancement : de vraies cartes de quêtes, traduites. */

function useFloat(delay: number, amp = 8) {
  const t = useSharedValue(0);
  useEffect(() => {
    const id = setTimeout(() => {
      t.value = withRepeat(
        withSequence(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.sin) })),
        -1,
        false,
        undefined,
        ReduceMotion.System,
      );
    }, delay);
    return () => clearTimeout(id);
  }, [delay, t]);
  return useAnimatedStyle(() => ({ transform: [{ translateY: -amp * t.value }] }));
}

function DomainTag({ dom }: { dom: DomainId }) {
  const { t } = useI18n();
  return (
    <View style={st.tag}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: domains[dom].color }} />
      <Text style={st.tagText}>{t(DOMAIN_KEY[dom])}</Text>
    </View>
  );
}

/** Accueil : trois cartes de quêtes qui flottent doucement. `scale` adapte la composition aux petits écrans. */
export function WelcomeArt({ scale = 1 }: { scale?: number }) {
  const { t } = useI18n();
  const cards: { ill: IllusId; h: number; dom: DomainId; title: string; rot: string; left: number; top: number }[] = [
    { ill: 'eau', h: 104, dom: 'corps', title: t('artWater'), rot: '-8deg', left: -6, top: 10 },
    { ill: 'sommeil', h: 76, dom: 'corps', title: t('artSleep'), rot: '7deg', left: 152, top: 0 },
    { ill: 'repas', h: 78, dom: 'corps', title: t('artMeal'), rot: '-3deg', left: 76, top: 196 },
  ];
  const f = [useFloat(0), useFloat(400), useFloat(800)];
  return (
    <View
      style={{ width: 300, height: 392, transform: [{ scale }], direction: 'ltr' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {cards.map((c, i) => (
        <Animated.View key={c.ill} style={[{ position: 'absolute', left: c.left, top: c.top }, f[i]]}>
          <View style={{ transform: [{ rotate: c.rot }] }}>
            <IllusBackdrop id={c.ill} style={st.mini}>
              <DomainTag dom={c.dom} />
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Illustration id={c.ill} height={c.h} />
              </View>
              <Text style={st.miniTitle} numberOfLines={2}>{c.title}</Text>
            </IllusBackdrop>
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const DEMO_XP = 40;

/**
 * Démo : la vraie carte « glisser pour valider » de l'appli, avec ses confettis et son XP.
 * Le geste se fait de gauche à droite dans toutes les langues (le curseur part de la gauche).
 */
export function DemoCard({ onDone, onLock }: { onDone: () => void; onLock: (l: boolean) => void }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const [burst, setBurst] = useState(0);
  const confirm = () => {
    success();
    setBurst((b) => b + 1);
    setDone(true);
    onDone();
  };
  return (
    <IllusBackdrop id="muscle" style={st.demo}>
      <View style={st.demoTop}>
        <DomainTag dom="corps" />
        <Glass tone="dark" clear style={st.xpBubble}>
          <Text style={st.xpText}>+{DEMO_XP} XP</Text>
        </Glass>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Illustration id="muscle" height={118} />
      </View>
      <Text style={st.demoTitle}>{t('demoQuest')}</Text>
      <View style={{ margin: 12, direction: 'ltr' }}>
        <SwipeToConfirm label={t('demoSwipe')} doneLabel={t('demoDone')} done={done} onConfirm={confirm} onActiveChange={onLock} tint={colors.dark} />
      </View>
      <Confetti burst={burst} palette={[domains.corps.color, colors.brand, colors.brandLight, '#FFFFFF', '#FFA89B']} originY={0.55} />
      <FloatingXp burst={burst} xp={DEMO_XP} />
    </IllusBackdrop>
  );
}

/** Ce que la quête a rapporté : la jauge de niveau se remplit. */
export function DemoOutcome() {
  const { t } = useI18n();
  return (
    <View style={st.outcome} accessibilityLiveRegion="polite">
      <Ring size={64} stroke={7} value={DEMO_XP / 100}>
        <Text style={st.ringText}>{t('demoLevel', { n: 1 })}</Text>
      </Ring>
      <Text style={st.outcomeText}>{t('demoResult', { xp: DEMO_XP })}</Text>
    </View>
  );
}

export const demoOutcomeEnter = { duration: MOTION.enter, easing: EASE_OUT };

const st = StyleSheet.create({
  mini: { width: 150, height: 190, borderRadius: 26, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' },
  miniTitle: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, color: colors.onPastel, padding: 12, paddingTop: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, margin: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.7)' },
  tagText: { fontSize: 11, lineHeight: 14, color: colors.onPastel, fontFamily: fonts.semibold },
  demo: { alignSelf: 'stretch', height: 300, borderRadius: 30, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' },
  demoTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 10 },
  demoTitle: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, color: colors.onPastel, paddingHorizontal: 16 },
  xpBubble: { paddingHorizontal: 12, paddingVertical: 6 },
  xpText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 13 },
  outcome: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 24, padding: 14 },
  ringText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.accent, textAlign: 'center' },
  outcomeText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.ink },
});
