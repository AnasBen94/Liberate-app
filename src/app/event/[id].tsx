import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { Glass } from '@/components/glass';
import { Scene } from '@/components/scene';
import { Button, Txt } from '@/components/ui';
import { Avatars, HeartButton } from '@/components/social';
import { tap } from '@/lib/device';
import { CATEGORIES, IRL_XP, dayLabel, friendsLabel, getEvents, priceLabel, whenLabel, type IrlEvent } from '@/lib/irl';
import { useApp } from '@/store/app';
import { colors, fonts, radius, space } from '@/theme';

/** Fiche d'une sortie : illustration en haut, fiche blanche qui remonte par-dessus, action en bas. */
export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [e, setE] = useState<IrlEvent | null>(null);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<number>(0);
  const interested = useApp((s) => s.interested);
  const irlPlans = useApp((s) => s.irlPlans);
  const toggleInterest = useApp((s) => s.toggleInterest);
  const goToEvent = useApp((s) => s.goToEvent);

  useEffect(() => {
    getEvents().then((all) => setE(all.find((x) => x.id === id) ?? null));
  }, [id]);

  if (!e) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} />;
  const going = irlPlans.some((pl) => pl.eventId === e.id);
  const on = interested.includes(e.id);
  const c = CATEGORIES[e.category];
  const steps = [
    { t: 'Avant', title: 'Invite tes amis', body: e.friendsInterested.length ? `${friendsLabel(e.friendsInterested)}. Propose-leur d'y aller ensemble.` : "Personne de ta liste n'y va encore : sois le premier à proposer." },
    { t: 'Sur place', title: `Rendez-vous à ${whenLabel(e.start)}`, body: `${e.venue}, ${e.area}. Appuie sur « J'y suis » en arrivant, à partir de ${whenLabel(e.start - 30)}.` },
    { t: 'Après', title: `+${IRL_XP} XP et un coffre`, body: 'Ta sortie compte comme une quête IRL et fait avancer ta série.' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <Scene kind={e.category} style={{ height: 380 }}>
          <View style={[st.topBar, { paddingTop: insets.top + 8 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={() => router.back()}>
              <Glass radius={26} style={st.round}>
                <Glyph name="back" size={20} />
              </Glass>
            </Pressable>
            <HeartButton on={on} onPress={() => { tap(); toggleInterest(e.id); }} size={52} />
          </View>
        </Scene>

        <View style={st.sheet}>
          <View style={st.handle} />
          <View style={st.titleRow}>
            <Txt v="title" style={{ flex: 1 }}>{e.title}</Txt>
            <View style={st.price}><Txt v="label" style={{ fontFamily: fonts.semibold }}>{priceLabel(e)}</Txt></View>
          </View>
          <View style={st.metaRow}>
            <View style={[st.dot, { backgroundColor: c.color }]} />
            <Txt v="label">{c.label} · {dayLabel(e.day)} · {whenLabel(e.start)}</Txt>
          </View>
          {e.friendsInterested.length ? (
            <View style={[st.metaRow, { marginTop: 10 }]}>
              <Avatars names={e.friendsInterested} size={26} ring={colors.bg} />
              <Txt v="label" style={{ textDecorationLine: 'underline' }}>{friendsLabel(e.friendsInterested)}</Txt>
            </View>
          ) : null}

          <Txt v="body" style={{ marginTop: space.lg, color: colors.ink }} numberOfLines={more ? undefined : 2}>
            {e.blurb} {e.venue}, {e.area} de chez toi. Une sortie simple pour décrocher de l'écran et voir du monde.
          </Txt>
          <Pressable onPress={() => setMore((v) => !v)} hitSlop={8}>
            <Txt v="label" style={{ textDecorationLine: 'underline', marginTop: 6 }}>{more ? 'Voir moins' : 'Lire plus'}</Txt>
          </Pressable>

          <Txt v="h2" style={{ marginTop: space.xxl, marginBottom: space.sm }}>Comment ça se passe</Txt>
          {steps.map((s, k) => {
            const isOpen = open === k;
            return (
              <Pressable key={s.t} onPress={() => { tap(); setOpen(isOpen ? -1 : k); }} style={st.step}>
                <Scene kind={k === 0 ? 'liens' : k === 1 ? e.category : 'fun'} style={st.stepImg} />
                <View style={{ flex: 1 }}>
                  <Txt v="caption">{s.t}</Txt>
                  <Txt v="label" style={{ fontFamily: fonts.semibold }}>{s.title}</Txt>
                  {isOpen ? <Txt v="small" style={{ marginTop: 6, color: colors.ink }}>{s.body}</Txt> : null}
                </View>
                <Txt v="h3" style={{ color: colors.muted }}>{isOpen ? '˄' : '˅'}</Txt>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={[st.foot, { paddingBottom: insets.bottom + 12 }]}>
        <Button
          label={going ? "C'est dans tes plans ✓" : "J'y vais"}
          disabled={going}
          onPress={() => {
            goToEvent(e, e.friendsInterested.slice(0, 2));
            router.back();
          }}
        />
        <Button kind="link" label="Inviter des amis" onPress={() => router.push({ pathname: '/new-plan', params: { eventId: e.id } })} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.lg },
  round: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  sheet: { marginTop: -36, backgroundColor: colors.bg, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: space.xl, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: '#D6D6DC', marginBottom: space.lg },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  price: { borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.surface },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 24, padding: 10, paddingRight: 16, marginTop: 10 },
  stepImg: { width: 72, height: 72, borderRadius: 18 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.xl, paddingTop: 12, backgroundColor: 'rgba(243,243,245,0.96)' },
});
