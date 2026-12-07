import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Choice, ChoiceGroup, Field, Stepper, Txt } from '@/components/ui';
import { FRIENDS, dayLabel, getEvents, whenLabel, type IrlEvent } from '@/lib/irl';
import { localDay } from '@/lib/progression';
import { useApp } from '@/store/app';
import { colors, space } from '@/theme';

const nextDays = (n: number) =>
  Array.from({ length: n }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() + k);
    return localDay(d);
  });

/** Créer un plan IRL : quoi, où, quand, avec qui. Depuis un événement, tout est pré-rempli. */
export default function NewPlan() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  const addIrlPlan = useApp((s) => s.addIrlPlan);
  const [event, setEvent] = useState<IrlEvent | null>(null);
  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState('');
  const [day, setDay] = useState(localDay());
  const [time, setTime] = useState(19 * 60);
  const [friends, setFriends] = useState<string[]>([]);
  const days = useMemo(() => nextDays(7), []);

  useEffect(() => {
    if (!eventId) return;
    getEvents().then((all) => {
      const e = all.find((x) => x.id === eventId);
      if (!e) return;
      setEvent(e);
      setTitle(e.title);
      setVenue(e.venue);
      setDay(e.day);
      setTime(e.start);
      setFriends(e.friendsInterested.slice(0, 2));
    });
  }, [eventId]);

  const ok = title.trim().length > 1 && venue.trim().length > 1;

  const save = () => {
    addIrlPlan({ title: title.trim(), venue: venue.trim(), day, time, friends, eventId: event?.id });
    router.back();
  };

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
          <Txt v="title">{event ? 'Inviter des amis' : 'Nouveau plan'}</Txt>
          <Txt v="small" style={{ marginTop: 4 }}>Le jour J, appuie sur « J’y suis » sur place pour gagner tes XP.</Txt>

          <Field label="Quoi" value={title} onChangeText={setTitle} placeholder="ex. Footing puis brunch" maxLength={60} />
          <Field label="Où" value={venue} onChangeText={setVenue} placeholder="ex. Parc de la Villette" maxLength={60} />

          <Txt v="label" style={{ marginTop: space.lg }}>Quand</Txt>
          <ChoiceGroup>
            {days.map((d) => <Choice key={d} label={dayLabel(d)} selected={d === day} onPress={() => setDay(d)} />)}
          </ChoiceGroup>
          <View style={{ marginTop: space.sm }}>
            <Stepper label="Heure" value={time} display={whenLabel(time)} min={6 * 60} max={23 * 60 + 30} step={30} onChange={setTime} />
          </View>

          <Txt v="label" style={{ marginTop: space.lg }}>Avec qui</Txt>
          <ChoiceGroup>
            {FRIENDS.map((f) => (
              <Choice key={f} label={f} selected={friends.includes(f)} onPress={() => setFriends((l) => (l.includes(f) ? l.filter((x) => x !== f) : [...l, f]))} />
            ))}
          </ChoiceGroup>
          <Txt v="caption" style={{ marginTop: space.sm }}>Amis d’exemple. Tes vrais contacts arriveront avec ton accord.</Txt>
        </ScrollView>
        <View style={st.foot}>
          <Button label={friends.length ? `Envoyer l'invitation à ${friends.length} ami${friends.length > 1 ? 's' : ''}` : 'Créer le plan'} onPress={save} disabled={!ok} />
          <Button kind="link" label="Annuler" onPress={() => router.back()} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: space.xl },
  foot: { paddingHorizontal: space.xl, paddingBottom: space.sm },
});
