import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  ReduceMotion,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, Glyph, Ring, Wordmark } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { Scene, type SceneKind } from '@/components/scene';
import { StageArt } from '@/components/stage';
import { Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { tap } from '@/lib/device';
import { colors, domains, fonts, space } from '@/theme';

const PAGES = [
  { title: 'Ta vraie vie,\nen quêtes', text: 'Salle, sommeil, amis, sorties : chaque jour, des quêtes simples tirées de tes objectifs.' },
  { title: 'Évolue\npour de vrai', text: "Chaque quête rapporte de l'XP. Garde ta série et passe de l'œuf au papillon légendaire." },
  { title: 'Un coach qui\nt’organise', text: 'Envoie ton programme de muscu ou ton emploi du temps : il place tes séances aux bons moments.' },
];

/** Présentation en 3 pages avant l'inscription. On peut la passer à tout moment. */
export default function Intro() {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const ref = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });

  useEffect(() => track('intro_viewed', {}), []);

  const goTo = (i: number) => {
    tap();
    ref.current?.scrollTo({ x: i * width, animated: true });
    setPage(i);
  };
  const start = () => router.replace({ pathname: '/onboarding', params: { start: '1' } });

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.top}>
        <Wordmark height={26} />
        {page < PAGES.length - 1 ? (
          <Pressable accessibilityRole="button" onPress={() => goTo(PAGES.length - 1)} hitSlop={12}>
            <Txt v="label" style={{ color: colors.muted, fontFamily: fonts.semibold }}>Passer</Txt>
          </Pressable>
        ) : null}
      </View>

      <Animated.ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={{ flex: 1 }}
      >
        {PAGES.map((pg, i) => (
          <View key={i} style={{ width, paddingHorizontal: space.xl }}>
            <View style={st.art}>
              <Parallax x={x} i={i} width={width}>
                {i === 0 ? <QuestStack /> : i === 1 ? <Evolve active={page === 1} /> : <Week active={page === 2} />}
              </Parallax>
            </View>
            <Txt v="display" style={st.title}>{pg.title}</Txt>
            <Txt v="body" style={st.text}>{pg.text}</Txt>
          </View>
        ))}
      </Animated.ScrollView>

      <View style={st.foot}>
        <View style={st.dots}>
          {PAGES.map((_, i) => <Dot key={i} x={x} i={i} width={width} />)}
        </View>
        {page < PAGES.length - 1 ? (
          <PressableScale accessibilityRole="button" onPress={() => goTo(page + 1)} style={st.cta}>
            <Txt v="label" style={st.ctaText}>Suivant</Txt>
            <Glyph name="arrow" size={20} color={colors.white} />
          </PressableScale>
        ) : (
          <Animated.View entering={FadeInDown.duration(300)} style={{ alignSelf: 'stretch' }}>
            <PressableScale accessibilityRole="button" onPress={start} style={[st.cta, { backgroundColor: colors.brand }]}>
              <Txt v="label" style={st.ctaText}>Créer mon parcours</Txt>
            </PressableScale>
            <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: '/onboarding', params: { demo: '1' } })} style={st.link}>
              <Txt v="label" style={{ fontFamily: fonts.semibold, color: colors.ink }}>Voir avec un profil d'exemple</Txt>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
}

function Parallax({ x, i, width, children }: { x: SharedValue<number>; i: number; width: number; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => {
    const p = (x.value - i * width) / width;
    return { opacity: interpolate(p, [-1, 0, 1], [0, 1, 0]), transform: [{ translateX: interpolate(p, [-1, 0, 1], [width * 0.35, 0, -width * 0.35]) }, { scale: interpolate(p, [-1, 0, 1], [0.85, 1, 0.85]) }] };
  });
  return <Animated.View style={st}>{children}</Animated.View>;
}

function Dot({ x, i, width }: { x: SharedValue<number>; i: number; width: number }) {
  const s = useAnimatedStyle(() => {
    const d = Math.min(1, Math.abs(x.value / width - i));
    return { width: interpolate(d, [0, 1], [28, 8]), opacity: interpolate(d, [0, 1], [1, 0.3]) };
  });
  return <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: colors.dark }, s]} />;
}

function useFloat(delay = 0, amp = 8) {
  const t = useSharedValue(0);
  useEffect(() => {
    const id = setTimeout(() => {
      t.value = withRepeat(withSequence(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.sin) })), -1, false, undefined, ReduceMotion.System);
    }, delay);
    return () => clearTimeout(id);
  }, [delay, t]);
  return useAnimatedStyle(() => ({ transform: [{ translateY: -amp * t.value }] }));
}

/** Page 1 : trois cartes de quêtes qui flottent. */
function QuestStack() {
  const cards: { kind: SceneKind; dom: keyof typeof domains; title: string; rot: string; left: number; top: number }[] = [
    { kind: 'liens', dom: 'liens', title: 'Appeler maman', rot: '-9deg', left: -6, top: 22 },
    { kind: 'esprit', dom: 'esprit', title: '25 min de lecture', rot: '8deg', left: 150, top: 8 },
    { kind: 'corps', dom: 'corps', title: 'Séance haut du corps', rot: '-2deg', left: 72, top: 118 },
  ];
  const f = [useFloat(0), useFloat(400), useFloat(800)];
  return (
    <View style={{ width: 300, height: 300 }}>
      {cards.map((c, i) => (
        <Animated.View key={c.title} style={[{ position: 'absolute', left: c.left, top: c.top, transform: [{ rotate: c.rot }] }, f[i]]}>
          <Scene kind={c.kind} shade style={st.mini}>
            <View style={st.miniTag}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: domains[c.dom].color }} />
              <Txt v="caption" style={{ fontSize: 11, lineHeight: 14, color: colors.ink, fontFamily: fonts.semibold }}>{domains[c.dom].label}</Txt>
            </View>
            <View style={{ flex: 1 }} />
            <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold, padding: 12 }} numberOfLines={2}>{c.title}</Txt>
          </Scene>
        </Animated.View>
      ))}
    </View>
  );
}

/** Page 2 : l'anneau d'XP se remplit et le papillon apparaît. */
function Evolve({ active }: { active: boolean }) {
  const f = useFloat(0, 6);
  return (
    <View style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center' }}>
      <Ring value={active ? 0.78 : 0.1} size={250} stroke={16}>
        <Animated.View style={f}>
          <StageArt level={9} size={150} />
        </Animated.View>
      </Ring>
      <View style={[st.chip, { top: 30, right: 6 }]}><Txt v="label" style={st.chipText}>+40 XP</Txt></View>
      <View style={[st.chip, { bottom: 34, left: 0, backgroundColor: colors.dark }]}>
        <Glyph name="flame" size={14} color="#FF8A3C" />
        <Txt v="label" style={st.chipText}>12 jours</Txt>
      </View>
    </View>
  );
}

/** Page 3 : une semaine qui se remplit, avec la bulle du coach. */
function Week({ active }: { active: boolean }) {
  const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const blocks = [
    [0, 'Cours', colors.line],
    [0, 'Séance A', colors.brand],
    [2, 'Cours', colors.line],
    [3, 'Séance B', colors.brand],
    [4, 'Cours', colors.line],
    [5, 'Séance C', colors.brand],
  ] as const;
  return (
    <View style={{ width: 300, height: 300, justifyContent: 'center' }}>
      <View style={st.weekCard}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {days.map((d, i) => (
            <View key={i} style={{ width: 34, alignItems: 'center', gap: 6 }}>
              <Txt v="caption" style={{ fontFamily: fonts.semibold }}>{d}</Txt>
              {blocks
                .filter((b) => b[0] === i)
                .map((b, k) =>
                  active ? (
                    <Animated.View key={k} entering={FadeInDown.delay(120 + i * 90 + k * 60).duration(350).reduceMotion(ReduceMotion.System)} style={[st.block, { backgroundColor: b[2] }]} />
                  ) : (
                    <View key={k} style={[st.block, { backgroundColor: b[2], opacity: 0 }]} />
                  ),
                )}
            </View>
          ))}
        </View>
      </View>
      {active ? (
        <Animated.View entering={FadeInDown.delay(800).duration(400).reduceMotion(ReduceMotion.System)} style={st.bubble}>
          <AppIcon size={34} />
          <Txt v="small" style={{ color: colors.ink, flex: 1 }}>3 séances placées après tes cours, avec un jour de repos entre chaque.</Txt>
        </Animated.View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.sm, minHeight: 44 },
  art: { height: 340, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: space.md },
  text: { color: colors.muted, marginTop: space.sm, fontSize: 17, lineHeight: 26 },
  foot: { paddingHorizontal: space.xl, paddingBottom: space.md, gap: space.lg, alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 6, alignSelf: 'flex-start' },
  cta: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, backgroundColor: colors.dark, borderRadius: 999, minHeight: 58, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  mini: { width: 150, height: 190, borderRadius: 26 },
  miniTag: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: colors.white, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, margin: 10 },
  chip: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.brand, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: colors.white, fontFamily: fonts.semibold },
  weekCard: { backgroundColor: colors.white, borderRadius: 28, padding: space.lg, minHeight: 170 },
  block: { width: 30, height: 34, borderRadius: 10 },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: 22, padding: 12, marginTop: 14, marginLeft: 30 },
});
