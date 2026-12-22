import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { CATEGORY_LOOK, Poster, openDirections } from '@/components/outings';
import { MapTile, Meta, Xp } from '@/components/sand';
import { Avatars, HeartButton } from '@/components/social';
import { Txt } from '@/components/ui';
import { success, tap } from '@/lib/device';
import { CATEGORIES, IRL_XP, dayLabel, getEvents, priceLabel, whenLabel, type IrlEvent } from '@/lib/irl';
import { useApp } from '@/store/app';
import { colors, fonts, space, isDark } from '@/theme';
import { tr } from '@/i18n/tr';

/** « Karim », « Karim et Inès », « Karim, Yanis et Sofia ». */
const names = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`);

/** Fiche d'une sortie : l'affiche, qui y va, le lieu, l'XP gagné sur place, puis « Je participe ». */
export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [e, setE] = useState<IrlEvent | null>(null);
  const interested = useApp((s) => s.interested);
  const irlPlans = useApp((s) => s.irlPlans);
  const toggleInterest = useApp((s) => s.toggleInterest);
  const goToEvent = useApp((s) => s.goToEvent);

  useEffect(() => {
    getEvents().then((all) => setE(all.find((x) => x.id === id) ?? null));
  }, [id]);

  if (!e) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  const going = irlPlans.some((pl) => pl.eventId === e.id);
  const on = interested.includes(e.id);
  const look = CATEGORY_LOOK[e.category];
  const f = e.friendsInterested;

  const share = async () => {
    try {
      await Share.share({ message: tr('{0} · {1} à {2} · {3}. On y va ?', e.title, dayLabel(e.day), whenLabel(e.start), e.venue) });
    } catch {
      // Partage indisponible (certains navigateurs) : rien à faire.
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[`${look.bg}66`, colors.bg]} style={st.tint} pointerEvents="none" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: space.xl, paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        <View style={st.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => router.back()} style={st.square}>
            <Glyph name="back" size={22} />
          </Pressable>
          <HeartButton on={on} onPress={() => { tap(); toggleInterest(e.id); }} size={52} />
        </View>

        <View style={st.posterWrap}>
          <Poster title={e.title} tag={e.tag} category={e.category} size={220} radius={36} />
        </View>

        <Txt v="title" style={st.title} accessibilityRole="header">{e.title}</Txt>
        <Meta
          style={{ justifyContent: 'center', marginTop: 4 }}
          items={[`${dayLabel(e.day)}, ${whenLabel(e.start)}`, <Xp key="xp" xp={IRL_XP} size={15} />, priceLabel(e)]}
        />

        <View style={{ gap: 10, marginTop: space.xl }}>
          {/* Amis */}
          <PressableScale scaleTo={0.98} accessibilityRole="button" onPress={() => router.push({ pathname: '/new-plan', params: { eventId: e.id } })} style={st.card}>
            {f.length ? <Avatars names={f} size={40} /> : <View style={st.iconCircle}><Glyph name="users" size={20} /></View>}
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontSize: 16 }} numberOfLines={2}>
                {f.length ? `${names(f)} ${f.length > 1 ? tr('sont intéressés') : tr('est intéressé·e')}` : tr('Personne de ta liste n\'y va encore')}
              </Txt>
              <Txt v="small">{tr('Invite des amis à venir avec toi')}</Txt>
            </View>
            <Glyph name="next" size={20} color={colors.muted} />
          </PressableScale>

          {/* Lieu */}
          <PressableScale scaleTo={0.98} accessibilityRole="button" accessibilityLabel={tr('Voir le lieu {0}', e.venue)} onPress={() => router.push({ pathname: '/lieu/[id]', params: { id: e.venueId } })} style={st.card}>
            <MapTile size={56} bg={isDark ? colors.panel : '#EDE6FA'} />
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontSize: 16 }} numberOfLines={1}>{e.venue}</Txt>
              <Txt v="small" numberOfLines={1}>{CATEGORIES[e.category].label} · {e.area}</Txt>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Itinéraire')} onPress={() => openDirections(e.venue)} style={st.navBtn} hitSlop={6}>
              <Glyph name="navigate" size={20} filled />
            </Pressable>
          </PressableScale>

          {/* XP sur place */}
          <View style={[st.card, { backgroundColor: colors.brandSoft }]}>
            <View style={[st.iconCircle, { backgroundColor: colors.brand }]}><Glyph name="bolt" size={20} color={colors.onBrand} /></View>
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontSize: 16, fontFamily: fonts.semibold, color: colors.accentInk }}>{tr('Valide sur place')}</Txt>
              <Txt v="small" style={{ color: colors.accentInk }}>{tr('« J’y suis » s’ouvre à  {0} : +{1}  XP, un coffre, et ta série avance.', whenLabel(e.start - 30), IRL_XP)}</Txt>
            </View>
          </View>
        </View>

        <Txt v="h2" style={{ marginTop: space.xxl }}>{tr('Détails')}</Txt>
        <Txt v="body" style={{ marginTop: 4, color: colors.muted }}>{tr('{0} {1}, {2}  de chez toi. Une sortie simple pour décrocher de l’écran et voir du monde.', e.blurb, e.venue, e.area)}</Txt>
      </ScrollView>

      <View style={[st.foot, { paddingBottom: insets.bottom + 14 }]}>
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ disabled: going }}
          disabled={going}
          onPress={() => {
            success();
            goToEvent(e, f.slice(0, 2));
          }}
          style={[st.join, going && { backgroundColor: colors.brand }]}
        >
          <Glyph name="check" size={20} color={colors.onBrand} strokeWidth={2.6} />
          <Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold, fontSize: 17 }}>{going ? tr('Dans tes plans') : tr('Je participe')}</Txt>
        </PressableScale>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Partager')} onPress={share} style={st.shareBtn}>
          <Glyph name="share" size={22} />
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  tint: { position: 'absolute', top: 0, left: 0, right: 0, height: 440 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  square: { width: 52, height: 52, borderRadius: 18, backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.65)', alignItems: 'center', justifyContent: 'center' },
  posterWrap: { alignSelf: 'center', borderRadius: 36, marginTop: -12, shadowColor: '#21174A', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 14 }, elevation: 6 },
  title: { textAlign: 'center', marginTop: space.xl, fontFamily: fonts.bold },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 28, padding: 12, paddingRight: 16 },
  iconCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  navBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, paddingHorizontal: space.xl, paddingTop: 12, backgroundColor: colors.bg },
  join: { flex: 1, minHeight: 58, borderRadius: 999, backgroundColor: colors.dark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  shareBtn: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
