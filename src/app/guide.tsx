import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph, type GlyphName } from '@/components/brand';
import { CoachLogo } from '@/components/coach';
import { PressableScale } from '@/components/motion';
import { tap } from '@/lib/device';
import { socialEnabled } from '@/lib/social';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

type Tab = 'index' | 'amis' | 'carte' | 'journal' | 'progres';

/** Les onglets, dans l'ordre de la barre du bas : la visite montre où se trouve chaque chose. */
const ALL_TABS: { id: Tab; icon: GlyphName; label: string }[] = [
  { id: 'index', icon: 'today', label: tr('Aujourd\'hui') },
  { id: 'amis', icon: 'users', label: tr('Amis') },
  { id: 'carte', icon: 'map', label: tr('Explorer') },
  { id: 'journal', icon: 'journal', label: tr('Journal') },
  { id: 'progres', icon: 'progress', label: tr('Progrès') },
];
const TABS = ALL_TABS.filter((t) => t.id !== 'amis' || socialEnabled);

interface Page {
  tab: Tab;
  icon: GlyphName | 'coach';
  tint: string;
  title: string;
  text: string;
  points: string[];
}

const ALL_PAGES: Page[] = [
  {
    tab: 'index',
    icon: 'today',
    tint: '#BDA2FF',
    title: tr('Une action à la fois'),
    text: tr('Chaque jour, l\'accueil te propose ta prochaine action, tout en haut.'),
    points: [tr('« J\'y vais » lance la quête et son minuteur'), tr('« Une autre » si celle-ci ne te va pas'), tr('Tes autres quêtes du jour sont juste en dessous')],
  },
  {
    tab: 'index',
    icon: 'flame',
    tint: '#D6A6F7',
    title: tr('Fais-la pour de vrai'),
    text: tr('Tu valides une fois la quête faite dans la vraie vie, pas avant.'),
    points: [tr('Tu gagnes des XP et ta série avance'), tr('Parfois, un coffre s\'ouvre avec une surprise'), tr('Défi du jour : 3 quêtes. Un gel peut sauver ta série')],
  },
  {
    tab: 'index',
    icon: 'coach',
    tint: '#F1E9FC',
    title: tr('Ton coach'),
    text: tr('La bulle en verre, en haut de l\'accueil, ouvre ton coach.'),
    points: [tr('Il connaît tes objectifs et ton plan'), tr('Demande-lui une idée de quête ou un conseil'), tr('Il te répond dans la langue de l\'appli')],
  },
  {
    tab: 'amis',
    icon: 'users',
    tint: '#F8B4EE',
    title: tr('Tes amis, dès le début'),
    text: tr('L\'onglet Amis est dans la barre du bas. Ajoute quelqu\'un avec son pseudo ou un code.'),
    points: [tr('Vos discussions privées au même endroit'), tr('Tu acceptes qui tu veux comme ami'), tr('Tu peux bloquer ou signaler à tout moment')],
  },
  {
    tab: 'amis',
    icon: 'camera',
    tint: '#F2D3FB',
    title: tr('Stories entre amis'),
    text: tr('Après une quête réussie, partage le moment avec tes amis.'),
    points: [tr('Une story de quête rapporte des XP'), tr('Seuls tes amis la voient, pendant 24 h'), tr('Leurs réactions arrivent en message privé')],
  },
  {
    tab: 'carte',
    icon: 'map',
    tint: '#D6A6F7',
    title: tr('Explorer autour de toi'),
    text: tr('La carte montre les parcs, terrains de sport, piscines et lieux culturels proches.'),
    points: [tr('Touche un lieu pour l\'itinéraire ou le partager'), tr('« Voir les sorties » pour les événements'), tr('Idéal pour trouver ta prochaine sortie')],
  },
  {
    tab: 'journal',
    icon: 'journal',
    tint: '#BDA2FF',
    title: tr('Ton journal'),
    text: tr('Le Journal garde ton suivi, selon tes objectifs.'),
    points: [tr('Choisis un suivi en haut : sommeil, eau, humeur…'), tr('Ajoute une valeur en quelques secondes'), tr('Ta semaine en un coup d\'œil')],
  },
  {
    tab: 'progres',
    icon: 'progress',
    tint: '#C3B3FF',
    title: tr('Regarde-toi progresser'),
    text: tr('Progrès montre ton chemin, jour après jour.'),
    points: [tr('De l\'œuf au papillon, niveau après niveau'), tr('Des badges pour ce que tu as vraiment fait'), tr('Un bilan pour voir ta semaine')],
  },
  {
    tab: 'index',
    icon: 'settings',
    tint: '#D9D3F2',
    title: tr('Ton profil et tes réglages'),
    text: tr('Touche ta photo en haut de l\'accueil pour ouvrir ton profil.'),
    points: [tr('Change ta photo, ta couleur et ton titre'), tr('Choisis l\'heure de ton rappel du jour'), tr('Revois cette visite dans Réglages')],
  },
];
const PAGES = ALL_PAGES.filter((p) => p.tab !== 'amis' || socialEnabled);

/**
 * Visite guidée complète : un écran court par fonction (accueil, quêtes, coach, amis, stories, carte,
 * journal, progrès, profil), avec l'onglet où la trouver.
 * S'ouvre une seule fois après l'inscription ; on peut la revoir depuis Réglages.
 */
export default function Guide() {
  const [i, setI] = useState(0);
  const setFirstRun = useApp((s) => s.setFirstRun);
  const p = PAGES[i];
  const last = i === PAGES.length - 1;

  const close = (to?: Tab) => {
    setFirstRun({ guideSeen: true });
    if (router.canGoBack()) router.back();
    if (to) router.navigate(to === 'index' ? '/(tabs)' : `/(tabs)/${to}`);
  };

  return (
    <SafeAreaView style={st.safe}>
      <View style={st.top}>
        <View style={st.dots} accessibilityLabel={tr('Étape {0} sur {1}', i + 1, PAGES.length)}>
          {PAGES.map((_, k) => (
            <View key={k} style={[st.dot, k === i && st.dotOn]} />
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={() => close()} hitSlop={12} style={st.skip}>
          <Text style={st.skipText}>{tr('Passer')}</Text>
        </Pressable>
      </View>

      <Animated.View key={i} entering={FadeIn.duration(250).reduceMotion(ReduceMotion.System)} style={st.body}>
        <View style={[st.art, p.icon !== 'coach' && { backgroundColor: p.tint }]}>
          {p.icon === 'coach' ? <CoachLogo size={148} /> : <Glyph name={p.icon} size={64} color={colors.onPastel} strokeWidth={1.8} />}
        </View>
        <Text style={st.title} accessibilityRole="header">{p.title}</Text>
        <Text style={st.text}>{p.text}</Text>
        <View style={st.points}>
          {p.points.map((pt) => (
            <View key={pt} style={st.point}>
              <View style={st.check}>
                <Glyph name="check" size={14} color={colors.onBrand} strokeWidth={2.6} />
              </View>
              <Text style={st.pointText}>{pt}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Mini barre d'onglets : l'onglet dont on parle est surligné, pour savoir où le trouver. */}
      <View style={st.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {TABS.map((t) => {
          const on = t.id === p.tab;
          return (
            <View key={t.id} style={st.item}>
              <View style={[st.pill, on && st.pillOn]}>
                <Glyph name={t.icon} size={20} color={on ? colors.onBrand : colors.muted} strokeWidth={on ? 2.2 : 1.9} />
              </View>
              <Text style={[st.label, on && st.labelOn]} numberOfLines={1}>{t.label}</Text>
            </View>
          );
        })}
      </View>

      <View style={st.actions}>
        {i > 0 ? (
          <PressableScale scaleTo={0.97} accessibilityRole="button" onPress={() => { tap(); setI(i - 1); }} style={st.back}>
            <Glyph name="back" size={20} color={colors.ink} />
          </PressableScale>
        ) : null}
        <PressableScale
          scaleTo={0.97}
          accessibilityRole="button"
          onPress={() => {
            tap();
            if (last) close('index');
            else setI(i + 1);
          }}
          style={st.next}
        >
          <Text style={st.nextText}>{last ? tr('C\'est parti') : tr('Suivant')}</Text>
        </PressableScale>
      </View>
      {p.tab === 'amis' ? (
        <Pressable accessibilityRole="button" onPress={() => close('amis')} style={st.link}>
          <Text style={st.linkText}>{tr('Ajouter un ami maintenant')}</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { width: 22, backgroundColor: colors.brand },
  skip: { minHeight: 44, justifyContent: 'center' },
  skipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.muted },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  art: { width: 150, height: 150, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, color: colors.ink, textAlign: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: 'center', maxWidth: 330 },
  points: { alignSelf: 'stretch', gap: 10, marginTop: 8, backgroundColor: colors.surface, borderRadius: 24, padding: 16 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  pointText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.ink },
  bar: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 999, padding: 6, marginBottom: 16 },
  item: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 },
  pill: { paddingHorizontal: 12, paddingVertical: 3, borderRadius: 999 },
  pillOn: { backgroundColor: colors.brand },
  label: { fontFamily: fonts.medium, fontSize: 10, color: colors.muted },
  labelOn: { fontFamily: fonts.semibold, color: colors.accent },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  back: { width: 56, minHeight: 56, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  next: { flex: 1, minHeight: 56, borderRadius: 999, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  nextText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.onBrand },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.accent },
});
