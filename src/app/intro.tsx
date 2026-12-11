import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  ZoomIn,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';

import { AppIcon, Glyph, Ring, Wordmark, type GlyphName } from '@/components/brand';
import { Confetti, FloatingXp } from '@/components/celebrate';
import { Glass, GlassBg, glassHost } from '@/components/glass';
import { IllusBackdrop, Illustration, type IllusId } from '@/components/illustrations';
import { SegmentGauge } from '@/components/gauge';
import { PressableScale, useCountUp } from '@/components/motion';
import { Scene, type SceneKind } from '@/components/scene';
import { Avatars } from '@/components/social';
import { StageArt } from '@/components/stage';
import { WeekFlames } from '@/components/streak';
import { SwipeToConfirm } from '@/components/swipe';
import { Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { success, tap } from '@/lib/device';
import { stageName } from '@/lib/progression';
import { currentWeek } from '@/lib/streaks';
import { colors, domains, fonts, pastel, space, type DomainId } from '@/theme';

type PageId = 'quetes' | 'domaines' | 'geste' | 'evolution' | 'serie' | 'coach' | 'sorties' | 'calories' | 'pret';

const PAGES: { id: PageId; title: string; text: string }[] = [
  { id: 'quetes', title: 'Ta vraie vie,\nen quêtes', text: 'Salle, sommeil, amis, sorties : chaque jour, des quêtes simples tirées de tes objectifs.' },
  { id: 'domaines', title: 'Quatre domaines,\nune seule appli', text: 'Ton corps, ton esprit, tes liens et ton fun. Tu choisis ce qui compte pour toi, Liberate fait le reste.' },
  { id: 'geste', title: 'Un geste\npour valider', text: "Quand c'est fait, tu glisses. Essaie sur la carte : c'est comme ça, tous les jours." },
  { id: 'evolution', title: 'Évolue\npour de vrai', text: "Chaque quête rapporte de l'XP. Dix niveaux, de l'œuf au papillon légendaire." },
  { id: 'serie', title: 'Garde\nta série', text: 'Une quête par jour suffit pour faire grandir ta flamme. Les paliers débloquent des coffres.' },
  { id: 'coach', title: 'Un coach qui\nt’organise', text: 'Envoie ton programme de muscu ou ton emploi du temps : il place tes séances aux bons moments.' },
  { id: 'sorties', title: 'Sors\nde ton écran', text: 'Des sorties près de chez toi, avec tes amis. Elles se valident sur place, pas depuis ton canapé.' },
  { id: 'calories', title: 'Ton journal,\ntes objectifs', text: 'Calories, sommeil, eau, lecture, sport… Tu suis ce qui compte pour toi, et tu crées tes propres objectifs.' },
  { id: 'pret', title: 'Ton plan\nen 2 minutes', text: 'Quelques questions sur toi et tes objectifs, et tes premières quêtes sont prêtes dès aujourd’hui.' },
];
const LAST = PAGES.length - 1;

/** Couleur du haut de chaque page de présentation. */
const PANEL = [pastel.coral, pastel.lavender, pastel.orange, pastel.sky, pastel.pink, pastel.mint, pastel.coral, pastel.lavender, pastel.orange];

/**
 * Présentation de Liberate avant l'inscription. Chaque page : un haut coloré coupé en biais avec son
 * illustration animée, puis le titre en violet, le texte, les points de pagination et la flèche.
 */
export default function Intro() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const x = useSharedValue(0);
  const ref = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  // Pendant la démo « glisser pour valider », les pages ne défilent pas.
  const [locked, setLocked] = useState(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });

  useEffect(() => track('intro_viewed', {}), []);
  useEffect(() => track('intro_page_viewed', { page: PAGES[page].id, index: page }), [page]);

  const goTo = (i: number) => {
    const n = Math.max(0, Math.min(LAST, i));
    tap();
    ref.current?.scrollTo({ x: n * width, animated: true });
    setPage(n);
  };
  const start = () => router.replace({ pathname: '/onboarding', params: { start: '1' } });

  const top = insets.top + 56;
  const panelH = Math.min(insets.top + 470, height * 0.6);
  const artScale = Math.min(1, (panelH - top - 40) / 320);

  return (
    <View style={st.safe}>
      <Animated.ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        scrollEnabled={!locked}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={{ flex: 1 }}
      >
        {PAGES.map((pg, i) => (
          <View key={pg.id} style={{ width }}>
            <View style={{ height: panelH, backgroundColor: PANEL[i % PANEL.length] }}>
              <View style={[st.art, { marginTop: top, transform: [{ scale: artScale }] }]}>
                <Parallax x={x} i={i} width={width}>
                  <Art id={pg.id} active={page === i} onLock={setLocked} />
                </Parallax>
              </View>
              {/* Coupe en biais en bas, coin blanc en haut à droite. */}
              <Svg width={width} height={panelH} style={StyleSheet.absoluteFill} pointerEvents="none">
                <Polygon points={`0,${panelH + 1} ${width},${panelH - 84} ${width},${panelH + 1}`} fill={colors.white} />
                <Polygon points={`${width - 74},0 ${width},0 ${width},${insets.top + 96}`} fill={colors.white} />
              </Svg>
            </View>
            <View style={st.copy}>
              <Txt v="display" style={st.title}>{pg.title}</Txt>
              <Txt v="body" style={st.text}>{pg.text}</Txt>
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      <View style={[st.top, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
        <Wordmark height={26} />
        {page < LAST ? (
          <Pressable accessibilityRole="button" onPress={() => goTo(LAST)} hitSlop={12} style={st.skip}>
            <Txt v="label" style={{ color: colors.ink, fontFamily: fonts.semibold }}>Passer</Txt>
          </Pressable>
        ) : null}
      </View>

      <View style={[st.foot, { paddingBottom: insets.bottom + space.lg }]}>
        {page < LAST ? (
          <View style={st.footRow}>
            <View style={st.dots} accessibilityLabel={`Page ${page + 1} sur ${PAGES.length}`}>
              {PAGES.map((p, i) => (
                <PageDot key={p.id} x={x} i={i} width={width} />
              ))}
            </View>
            <PressableScale accessibilityRole="button" accessibilityLabel={page === 0 ? 'Découvrir' : 'Page suivante'} onPress={() => goTo(page + 1)} style={st.next}>
              <Glyph name="arrow" size={24} color={colors.white} />
            </PressableScale>
          </View>
        ) : (
          <Animated.View entering={FadeInDown.duration(300)} style={{ alignSelf: 'stretch' }}>
            <PressableScale accessibilityRole="button" onPress={start} style={st.cta}>
              <Txt v="label" style={st.ctaText}>Créer mon parcours</Txt>
            </PressableScale>
            <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: '/onboarding', params: { demo: '1' } })} style={st.link}>
              <Txt v="label" style={{ fontFamily: fonts.semibold, color: colors.ink, textDecorationLine: 'underline' }}>Voir avec un profil d’exemple</Txt>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

function Art({ id, active, onLock }: { id: PageId; active: boolean; onLock: (l: boolean) => void }) {
  switch (id) {
    case 'quetes':
      return <QuestStack />;
    case 'domaines':
      return <Domains active={active} />;
    case 'geste':
      return <TryIt onLock={onLock} />;
    case 'evolution':
      return <Evolve key={String(active)} active={active} />;
    case 'serie':
      return <Streak key={String(active)} active={active} />;
    case 'coach':
      return <Week active={active} />;
    case 'sorties':
      return <Outings active={active} />;
    case 'calories':
      return <Journal key={String(active)} active={active} />;
    case 'pret':
      return <Ready active={active} />;
  }
}

/* ---------------------------------------------------------------- mouvements partagés */

function Parallax({ x, i, width, children }: { x: SharedValue<number>; i: number; width: number; children: ReactNode }) {
  const s = useAnimatedStyle(() => {
    const p = (x.value - i * width) / width;
    return {
      opacity: interpolate(p, [-1, 0, 1], [0, 1, 0]),
      transform: [{ translateX: interpolate(p, [-1, 0, 1], [width * 0.35, 0, -width * 0.35]) }, { scale: interpolate(p, [-1, 0, 1], [0.85, 1, 0.85]) }],
    };
  });
  return <Animated.View style={s}>{children}</Animated.View>;
}

/** Point de pagination : pilule violette pleine pour la page affichée, contour pour les autres. */
function PageDot({ x, i, width }: { x: SharedValue<number>; i: number; width: number }) {
  const s = useAnimatedStyle(() => {
    const d = Math.min(1, Math.abs(x.value / width - i));
    return { width: 14 + (1 - d) * 22, backgroundColor: d < 0.5 ? colors.brand : 'transparent' };
  });
  return <Animated.View style={[st.dot, s]} />;
}

function useFloat(delay = 0, amp = 8) {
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

const enter = (delay: number) => FadeInDown.delay(delay).duration(420).springify().damping(16).reduceMotion(ReduceMotion.System);

/* ---------------------------------------------------------------- illustrations */

/** 1. Trois cartes de quêtes qui flottent. */
function QuestStack() {
  const cards: { ill: IllusId; h: number; dom: DomainId; title: string; rot: string; left: number; top: number }[] = [
    { ill: 'eau', h: 110, dom: 'corps', title: 'Boire 8 verres', rot: '-9deg', left: -10, top: 4 },
    { ill: 'sommeil', h: 78, dom: 'corps', title: 'Au lit avant 23 h', rot: '8deg', left: 156, top: 0 },
    { ill: 'repas', h: 80, dom: 'corps', title: 'Un repas équilibré', rot: '-2deg', left: 74, top: 140 },
  ];
  const f = [useFloat(0), useFloat(400), useFloat(800)];
  return (
    <View style={{ width: 300, height: 330 }}>
      {cards.map((c, i) => (
        <Animated.View key={c.title} style={[{ position: 'absolute', left: c.left, top: c.top, transform: [{ rotate: c.rot }] }, f[i]]}>
          <IllusBackdrop id={c.ill} style={[st.mini, st.miniShadow]}>
            <DomainTag dom={c.dom} />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Illustration id={c.ill} height={c.h} />
            </View>
            <Txt v="label" style={{ fontFamily: fonts.semibold, padding: 12, paddingTop: 4 }} numberOfLines={2}>{c.title}</Txt>
          </IllusBackdrop>
        </Animated.View>
      ))}
    </View>
  );
}

function DomainTag({ dom }: { dom: DomainId }) {
  return (
    <Glass clear style={st.miniTag}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: domains[dom].color }} />
      <Txt v="caption" style={{ fontSize: 11, lineHeight: 14, color: colors.ink, fontFamily: fonts.semibold }}>{domains[dom].label}</Txt>
    </Glass>
  );
}

/** 2. Les quatre domaines, en tuiles qui arrivent une à une. */
function Domains({ active }: { active: boolean }) {
  const items: { id: DomainId; icon: GlyphName; ex: string }[] = [
    { id: 'corps', icon: 'dumbbell', ex: 'Salle, repas, sommeil' },
    { id: 'esprit', icon: 'spark', ex: 'Apprendre, souffler' },
    { id: 'liens', icon: 'heart', ex: 'Famille, amis, couple' },
    { id: 'fun', icon: 'pin', ex: 'Sorties, déconnexion' },
  ];
  return (
    <View style={st.grid}>
      {items.map((it, i) => {
        const tile = (
          <View style={[st.tile, { backgroundColor: domains[it.id].color + '1F' }]}>
            <View style={[st.tileIcon, { backgroundColor: domains[it.id].color }]}>
              <Glyph name={it.icon} size={22} color={colors.white} />
            </View>
            <Txt v="h3" style={{ marginTop: 12 }}>{domains[it.id].label}</Txt>
            <Txt v="caption" style={{ color: colors.ink, opacity: 0.7 }}>{it.ex}</Txt>
          </View>
        );
        return active ? (
          <Animated.View key={it.id} entering={ZoomIn.delay(100 + i * 130).springify().damping(14).reduceMotion(ReduceMotion.System)}>
            {tile}
          </Animated.View>
        ) : (
          <View key={it.id} style={{ opacity: 0 }}>
            {tile}
          </View>
        );
      })}
    </View>
  );
}

/** 3. Démo interactive : on glisse pour de vrai, et ça fête. */
function TryIt({ onLock }: { onLock: (l: boolean) => void }) {
  const [done, setDone] = useState(false);
  const [burst, setBurst] = useState(0);
  const confirm = () => {
    success();
    setBurst((b) => b + 1);
    setDone(true);
    setTimeout(() => setDone(false), 2600);
  };
  return (
    <IllusBackdrop id="muscle" style={[st.demo, st.miniShadow]}>
      <View style={st.demoTop}>
        <DomainTag dom="corps" />
        <Glass tone="dark" clear style={st.xpBubble}>
          <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold }}>+40 XP</Txt>
        </Glass>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Illustration id="muscle" height={128} />
      </View>
      <Txt v="h2" style={{ paddingHorizontal: 16 }}>Séance haut du corps</Txt>
      <View style={{ margin: 12 }}>
        <SwipeToConfirm label="Glisse pour essayer" doneLabel="Bien joué !" done={done} onConfirm={confirm} onActiveChange={onLock} tint={colors.dark} />
      </View>
      <Confetti burst={burst} palette={[domains.corps.color, colors.brand, colors.brandLight, '#FFFFFF', '#F2B544']} originY={0.55} />
      <FloatingXp burst={burst} xp={40} />
    </IllusBackdrop>
  );
}

const EVOLVE_STEPS = [1, 2, 5, 7, 9, 10];

/** 4. L'anneau d'XP se remplit pendant que la forme évolue, de l'œuf au papillon doré. */
function Evolve({ active }: { active: boolean }) {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setK((v) => (v + 1) % EVOLVE_STEPS.length), 1100);
    return () => clearInterval(id);
  }, [active]);
  const level = EVOLVE_STEPS[k];
  return (
    <View style={{ width: 300, height: 310, alignItems: 'center', justifyContent: 'center' }}>
      <Ring value={active ? level / 10 : 0.05} size={250} stroke={16}>
        <Animated.View key={level} entering={ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System)}>
          <StageArt level={level} size={150} />
        </Animated.View>
      </Ring>
      <Glass tone="brand" style={[st.chip, { top: 20, right: 0 }]}>
        <Txt v="label" style={st.chipText}>Niveau {level}</Txt>
      </Glass>
      <Glass tone="dark" style={[st.chip, { bottom: 20, left: 0 }]}>
        <Txt v="label" style={st.chipText}>{stageName(level)}</Txt>
      </Glass>
    </View>
  );
}

/** 5. La semaine s'allume jour après jour et le compteur de série monte. */
function Streak({ active }: { active: boolean }) {
  const week = currentWeek();
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (!active) return;
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setLit(n);
      if (n >= 7) clearInterval(id);
    }, 260);
    return () => clearInterval(id);
  }, [active]);
  const days = useCountUp(active ? 12 : 0, 1800);
  const float = useFloat(0, 6);
  return (
    <View style={{ width: 320, height: 310, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[st.flame, float]}>
        <Glyph name="flame" size={64} color={colors.brand} />
      </Animated.View>
      <Txt v="display" style={{ fontSize: 44, lineHeight: 52, marginTop: 8 }}>{Math.round(days)} jours</Txt>
      <Txt v="small">de série · prochain palier à 14</Txt>
      <View style={[st.weekCard, glassHost]}>
        <GlassBg radius={24} />
        <WeekFlames active={(d) => week.findIndex((w) => w.day === d) < lit} />
      </View>
    </View>
  );
}

/** 6. Une semaine qui se remplit, avec la bulle du coach. */
function Week({ active }: { active: boolean }) {
  const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const blocks = [
    [0, colors.line],
    [0, colors.brand],
    [1, colors.line],
    [2, colors.line],
    [3, colors.brand],
    [4, colors.line],
    [5, colors.brand],
  ] as const;
  return (
    <View style={{ width: 310, height: 310, justifyContent: 'center' }}>
      <View style={[st.weekGrid, glassHost]}>
        <GlassBg radius={28} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {days.map((d, i) => (
            <View key={i} style={{ width: 34, alignItems: 'center', gap: 6 }}>
              <Txt v="caption" style={{ fontFamily: fonts.semibold }}>{d}</Txt>
              {blocks
                .filter((b) => b[0] === i)
                .map((b, k) =>
                  active ? (
                    <Animated.View key={k} entering={FadeInDown.delay(120 + i * 90 + k * 60).duration(350).reduceMotion(ReduceMotion.System)} style={[st.block, { backgroundColor: b[1] }]} />
                  ) : (
                    <View key={k} style={[st.block, { backgroundColor: b[1], opacity: 0 }]} />
                  ),
                )}
            </View>
          ))}
        </View>
        <View style={st.legend}>
          <View style={[st.legendDot, { backgroundColor: colors.line }]} />
          <Txt v="caption">Cours</Txt>
          <View style={[st.legendDot, { backgroundColor: colors.brand, marginLeft: 12 }]} />
          <Txt v="caption">Séances</Txt>
        </View>
      </View>
      {active ? (
        <Animated.View entering={enter(800)} style={st.bubble}>
          <AppIcon size={34} />
          <Txt v="small" style={{ color: colors.ink, flex: 1 }}>3 séances placées après tes cours, avec un jour de repos entre chaque.</Txt>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** 7. Deux sorties avec des amis, validation sur place. */
function Outings({ active }: { active: boolean }) {
  const f = [useFloat(0, 6), useFloat(500, 6)];
  const cards: { kind: SceneKind; title: string; when: string; friends: string[] }[] = [
    { kind: 'culture', title: 'Expo photo gratuite', when: 'Sam. 15 h', friends: ['Inès', 'Yanis'] },
    { kind: 'sport', title: 'Footing collectif 5 km', when: 'Dim. 10 h', friends: ['Sarah', 'Léo', 'Nora'] },
  ];
  return (
    <View style={{ width: 310, height: 310 }}>
      {cards.map((c, i) => (
        <Animated.View key={c.title} style={[{ position: 'absolute', left: i ? 72 : 0, top: i ? 128 : 6, transform: [{ rotate: i ? '3deg' : '-4deg' }] }, f[i]]}>
          <Scene kind={c.kind} shade style={st.event}>
            <View style={{ flex: 1 }} />
            <View style={{ padding: 12 }}>
              <Txt v="caption" style={{ color: 'rgba(255,255,255,0.85)' }}>{c.when}</Txt>
              <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{c.title}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                <Avatars names={c.friends} size={22} />
                <Txt v="caption" style={{ color: colors.white }}>{c.friends.length} amis</Txt>
              </View>
            </View>
          </Scene>
        </Animated.View>
      ))}
      {active ? (
        <Animated.View entering={ZoomIn.delay(500).springify().damping(12).reduceMotion(ReduceMotion.System)} style={{ position: 'absolute', right: -4, top: 84 }}>
          <Glass tone="brand" style={st.chipIn}>
            <Glyph name="pin" size={14} color={colors.white} />
            <Txt v="label" style={st.chipText}>+60 XP sur place</Txt>
          </Glass>
        </Animated.View>
      ) : null}
    </View>
  );
}

const JOURNAL = [
  { label: 'Calories', icon: 'flame' as GlyphName, color: domains.corps.color, value: 0.65, big: '1 380', unit: 'sur 2 120 kcal' },
  { label: 'Sommeil', icon: 'moon' as GlyphName, color: domains.esprit.color, value: 0.94, big: '7 h 30', unit: 'objectif 8 h' },
  { label: 'Lecture', icon: 'book' as GlyphName, color: domains.fun.color, value: 0.75, big: '15', unit: 'sur 20 pages' },
  { label: 'Eau', icon: 'droplet' as GlyphName, color: '#3DB5FF', value: 0.5, big: '4', unit: 'sur 8 verres' },
];

/** 8. Le journal passe d'un suivi à l'autre : la jauge se remplit pour chacun. */
function Journal({ active }: { active: boolean }) {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setK((v) => (v + 1) % JOURNAL.length), 1700);
    return () => clearInterval(id);
  }, [active]);
  const cur = JOURNAL[k];
  return (
    <View style={{ width: 320, height: 320, alignItems: 'center' }}>
      <View style={st.jChips}>
        {JOURNAL.map((j, i) => (
          <View key={j.label} style={[st.jChip, i === k && { backgroundColor: colors.dark }]}>
            <Glyph name={j.icon} size={13} color={i === k ? colors.white : j.color} />
            <Txt v="caption" style={{ fontFamily: fonts.semibold, color: i === k ? colors.white : colors.ink, fontSize: 11, lineHeight: 14 }}>{j.label}</Txt>
          </View>
        ))}
      </View>
      <SegmentGauge value={active ? cur.value : 0} size={250}>
        <Animated.View key={cur.label} entering={FadeIn.duration(300)} style={{ alignItems: 'center' }}>
          <Glyph name={cur.icon} size={20} color={cur.color} />
          <Txt v="display" style={{ fontSize: 36, lineHeight: 44 }}>{cur.big}</Txt>
          <Txt v="small">{cur.unit}</Txt>
        </Animated.View>
      </SegmentGauge>
      {active ? (
        <Animated.View entering={ZoomIn.delay(600).springify().damping(13).reduceMotion(ReduceMotion.System)} style={{ position: 'absolute', bottom: 0, right: 6 }}>
          <Glass tone="dark" style={st.chipIn}>
            <Glyph name="plus" size={14} color={colors.white} />
            <Txt v="label" style={st.chipText}>Objectif perso</Txt>
          </Glass>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** 9. Ce qui se passe ensuite, coché ligne par ligne. */
function Ready({ active }: { active: boolean }) {
  const steps: { icon: GlyphName; label: string; sub: string }[] = [
    { icon: 'profile', label: 'Quelques questions sur toi', sub: 'Environ 2 minutes' },
    { icon: 'calendar', label: 'Ton plan calculé', sub: 'Calories, sommeil, séances' },
    { icon: 'flame', label: 'Tes premières quêtes', sub: "Dès aujourd'hui" },
  ];
  return (
    <View style={{ width: 310, height: 310, justifyContent: 'center' }}>
      <Animated.View entering={FadeIn.duration(400)} style={{ alignItems: 'center', marginBottom: space.md }}>
        <AppIcon size={56} />
      </Animated.View>
      {steps.map((s, i) =>
        active ? (
          <Animated.View key={s.label} entering={enter(200 + i * 220)} style={[st.readyRow, glassHost]}>
            <GlassBg radius={20} />
            <View style={st.readyIcon}>
              <Glyph name={s.icon} size={18} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{s.label}</Txt>
              <Txt v="caption">{s.sub}</Txt>
            </View>
            <Animated.View entering={ZoomIn.delay(420 + i * 220).springify().reduceMotion(ReduceMotion.System)} style={st.readyCheck}>
              <Glyph name="check" size={14} color={colors.white} strokeWidth={3} />
            </Animated.View>
          </Animated.View>
        ) : (
          <View key={s.label} style={[st.readyRow, { opacity: 0 }]} />
        ),
      )}
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, minHeight: 44 },
  skip: { backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  art: { height: 320, alignItems: 'center', justifyContent: 'center' },
  copy: { paddingHorizontal: space.xl + 4, paddingTop: space.md },
  title: { color: colors.brand, fontSize: 30, lineHeight: 36, letterSpacing: -0.4 },
  text: { color: colors.ink, opacity: 0.8, marginTop: space.md, fontSize: 16, lineHeight: 24 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.xl + 4, alignItems: 'center' },
  footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.brand },
  next: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.coralDark, alignItems: 'center', justifyContent: 'center' },
  cta: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, backgroundColor: colors.coralDark, borderRadius: 999, minHeight: 58, alignItems: 'center', justifyContent: 'center' },
  jChips: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  jChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.white, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 6 },
  ctaText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  mini: { width: 150, height: 190, borderRadius: 26 },
  miniShadow: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' },
  miniTag: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, margin: 10 },
  grid: { width: 300, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: 144, height: 144, borderRadius: 26, padding: 14 },
  tileIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  demo: { width: 300, height: 300, borderRadius: 30 },
  demoTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 10 },
  xpBubble: { paddingHorizontal: 12, paddingVertical: 6 },
  chip: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8 },
  chipIn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: colors.white, fontFamily: fonts.semibold },
  flame: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  weekCard: { alignSelf: 'stretch', backgroundColor: colors.white, borderRadius: 24, paddingVertical: 12, paddingHorizontal: 8, marginTop: space.lg },
  weekGrid: { backgroundColor: colors.white, borderRadius: 28, padding: space.lg, minHeight: 190 },
  block: { width: 30, height: 34, borderRadius: 10 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 'auto', paddingTop: 12 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: 22, padding: 12, marginTop: 14, marginLeft: 30 },
  event: { width: 230, height: 170, borderRadius: 26 },
  readyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10, minHeight: 60 },
  readyIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  readyCheck: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
});
