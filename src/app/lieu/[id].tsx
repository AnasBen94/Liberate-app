import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph, type GlyphName } from '@/components/brand';
import { Appear } from '@/components/motion';
import { CATEGORY_LOOK, EventRow, openDirections } from '@/components/outings';
import { Txt } from '@/components/ui';
import { tap } from '@/lib/device';
import { CATEGORIES, getEvents, slugify, venuesFrom, type IrlEvent } from '@/lib/irl';
import { localDay } from '@/lib/progression';
import { useApp } from '@/store/app';
import { colors, fonts, space, isDark } from '@/theme';
import { tr } from '@/i18n/tr';

/** Page d'un lieu : son « logo », comment y aller, et toutes les sorties qui s'y passent cette semaine. */
export default function VenueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<IrlEvent[] | null>(null);
  const [tab, setTab] = useState<'events' | 'about'>('events');
  const irlPlans = useApp((s) => s.irlPlans);
  const done = useApp((s) => s.done);

  useEffect(() => {
    getEvents().then(setEvents);
  }, []);

  if (!events) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  const v = venuesFrom(events, localDay()).find((x) => x.id === id);
  if (!v) {
    return (
      <View style={[st.missing, { paddingTop: insets.top + 24 }]}>
        <Txt v="h2">{tr('Lieu introuvable')}</Txt>
        <Txt v="small" style={{ marginTop: 6, textAlign: 'center' }}>{tr('Il n’a plus de sortie prévue cette semaine.')}</Txt>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={[st.action, { marginTop: space.xl, flex: 0, paddingHorizontal: 24 }]}>
          <Txt v="label">{tr('Retour')}</Txt>
        </Pressable>
      </View>
    );
  }
  const look = CATEGORY_LOOK[v.category];
  const visited = irlPlans.some((pl) => slugify(pl.venue) === v.id && (pl.checkedIn || done.includes(`irl-${pl.id}`)));
  const cats = Array.from(new Set(v.events.map((e) => CATEGORIES[e.category].label.toLowerCase())));

  const share = async () => {
    try {
      await Share.share({ message: tr('{0} ({1}) : {2} sortie{3} cette semaine sur Liberate.', v.name, v.area, v.events.length, v.events.length > 1 ? 's' : '') });
    } catch {
      // Partage indisponible : rien à faire.
    }
  };
  const actions: { icon: GlyphName; label: string; onPress: () => void }[] = [
    { icon: 'navigate', label: tr('Itinéraire'), onPress: () => openDirections(v.name) },
    { icon: 'share', label: tr('Partager'), onPress: share },
    { icon: 'calendarAdd', label: tr('Créer un plan'), onPress: () => router.push('/new-plan') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[`${look.bg}55`, colors.bg]} style={st.tint} pointerEvents="none" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: space.xl, paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <View style={st.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => router.back()} style={st.square}>
            <Glyph name="back" size={22} />
          </Pressable>
        </View>

        {/* « Logo » du lieu : la couleur de sa catégorie principale et son nom en capitales. */}
        <View style={st.logoWrap}>
          <View style={[st.logo, { backgroundColor: look.bg }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Glyph name={look.icon} size={64} color={look.accent} />
            <Text style={[st.logoText, { color: look.fg }]} numberOfLines={2}>{v.name.toUpperCase()}</Text>
          </View>
        </View>

        <Txt v="title" style={st.name} accessibilityRole="header">{v.name}</Txt>
        <Txt v="small" style={{ textAlign: 'center', marginTop: 2 }}>{CATEGORIES[v.category].label} · {v.area}</Txt>
        <View style={st.badge}>
          <Glyph name={visited ? 'check' : 'spark'} size={14} color={colors.accent} />
          <Txt v="caption" style={{ color: colors.accentInk, fontFamily: fonts.semibold }}>{visited ? tr('Tu y es déjà allé') : tr('Nouveau lieu pour toi')}</Txt>
        </View>

        <View style={st.actions}>
          {actions.map((a) => (
            <Pressable key={a.label} accessibilityRole="button" onPress={() => { tap(); a.onPress(); }} style={st.action}>
              <Glyph name={a.icon} size={22} filled={a.icon === 'navigate'} />
              <Txt v="label" style={{ fontSize: 14 }}>{a.label}</Txt>
            </Pressable>
          ))}
        </View>

        <View style={st.tabs} accessibilityRole="tablist">
          {(['events', 'about'] as const).map((t) => {
            const sel = tab === t;
            return (
              <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: sel }} onPress={() => setTab(t)} style={[st.tab, sel && st.tabOn]}>
                <Txt v="label" style={{ fontFamily: sel ? fonts.semibold : fonts.medium, color: sel ? colors.ink : colors.muted }}>
                  {t === 'events' ? tr('Événements ({0})', v.events.length) : tr('À propos')}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        {tab === 'events' ? (
          <View style={{ gap: 12, marginTop: space.lg }}>
            {v.events.map((e, i) => <Appear key={e.id} index={i}><EventRow e={e} /></Appear>)}
          </View>
        ) : (
          <View style={st.about}>
            <Txt v="body">{tr('{0}, {1} de chez toi. Cette semaine : {2} sortie{3} ({4}).', v.name, v.area, v.events.length, v.events.length > 1 ? 's' : '', cats.join(', '))}</Txt>
            <Txt v="small" style={{ marginTop: 8 }}>{tr('Horaires, téléphone et site web arrivent avec les vrais agendas.')}</Txt>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  tint: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
  missing: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', paddingHorizontal: space.xl },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  square: { width: 52, height: 52, borderRadius: 18, backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.65)', alignItems: 'center', justifyContent: 'center' },
  logoWrap: { alignSelf: 'center', borderRadius: 36, marginTop: -12, shadowColor: '#1E1F22', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 14 }, elevation: 6 },
  logo: { width: 200, height: 200, borderRadius: 36, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 18 },
  logoText: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 22, letterSpacing: 0.6, textAlign: 'center' },
  name: { textAlign: 'center', marginTop: space.xl, fontFamily: fonts.bold },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', backgroundColor: colors.brandSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: space.xl },
  action: { flex: 1, minHeight: 80, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 6 },
  tabs: { flexDirection: 'row', marginTop: space.xl, borderBottomWidth: 1.5, borderBottomColor: colors.line },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent', marginBottom: -1.5 },
  tabOn: { borderBottomColor: colors.ink },
  about: { backgroundColor: colors.surface, borderRadius: 28, padding: space.lg, marginTop: space.lg },
});
