import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Switch } from '@/components/settings';
import { Button, Choice, ChoiceGroup, Field, Stepper, Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { shareOnWhatsApp } from '@/lib/whatsapp';
import { FRIENDS, NO_PHONE_IDEAS, dayLabel, fullDay, getEvents, whenLabel, type IrlEvent } from '@/lib/irl';
import { localDay } from '@/lib/progression';
import { useApp } from '@/store/app';
import { colors, space } from '@/theme';
import { tr } from '@/i18n/tr';

const nextDays = (n: number) =>
  Array.from({ length: n }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() + k);
    return localDay(d);
  });

/** Créer un plan IRL : quoi, où, quand, avec qui. Depuis un événement, tout est pré-rempli. */
export default function NewPlan() {
  const { eventId, idea: ideaId } = useLocalSearchParams<{ eventId?: string; idea?: string }>();
  const idea = NO_PHONE_IDEAS.find((i) => i.id === ideaId);
  const addIrlPlan = useApp((s) => s.addIrlPlan);
  const [event, setEvent] = useState<IrlEvent | null>(null);
  const [title, setTitle] = useState<string>(idea?.title ?? '');
  const [venue, setVenue] = useState<string>(idea?.venue ?? '');
  const [noPhone, setNoPhone] = useState(!!idea);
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
    addIrlPlan({ title: title.trim(), venue: venue.trim(), day, time, friends, eventId: event?.id, noPhone: noPhone || undefined });
    router.back();
  };

  // L'invitation part par WhatsApp : pas besoin que l'ami ait Liberate.
  const saveAndShare = () => {
    const text = noPhone
      ? tr('« {0} », {1} à {2}. Lieu : {3}. On range les téléphones. Tu viens ?', title.trim(), fullDay(day), whenLabel(time), venue.trim())
      : tr('« {0} », {1} à {2}. Lieu : {3}. Tu viens ?', title.trim(), fullDay(day), whenLabel(time), venue.trim());
    track('invite_shared', { by: 'whatsapp', what: 'plan' });
    save();
    void shareOnWhatsApp(text);
  };

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
          <Txt v="title">{event ? tr('Inviter des amis') : tr('Nouveau plan')}</Txt>
          <Txt v="small" style={{ marginTop: 4 }}>{tr('Le jour J, appuie sur « J’y suis » sur place pour gagner tes XP.')}</Txt>

          <Field label={tr('Quoi')} value={title} onChangeText={setTitle} placeholder={tr('ex. Footing puis brunch')} maxLength={60} />
          <Field label={tr('Où')} value={venue} onChangeText={setVenue} placeholder={tr('ex. Parc de la Villette')} maxLength={60} />

          <Txt v="label" style={{ marginTop: space.lg }}>{tr('Quand')}</Txt>
          <ChoiceGroup>
            {days.map((d) => <Choice key={d} label={dayLabel(d)} selected={d === day} onPress={() => setDay(d)} />)}
          </ChoiceGroup>
          <View style={{ marginTop: space.sm }}>
            <Stepper label={tr('Heure')} value={time} display={whenLabel(time)} min={6 * 60} max={23 * 60 + 30} step={30} onChange={setTime} />
          </View>

          <View style={st.noPhone}>
            <View style={{ flex: 1 }}>
              <Txt v="label">{tr('Sans téléphone')}</Txt>
              <Txt v="small">{tr('On les range en arrivant, et on profite.')}</Txt>
            </View>
            <Switch on={noPhone} label={tr('Sans téléphone')} onPress={() => setNoPhone((v) => !v)} />
          </View>

          <Txt v="label" style={{ marginTop: space.lg }}>{tr('Avec qui')}</Txt>
          <ChoiceGroup>
            {FRIENDS.map((f) => (
              <Choice key={f} label={f} selected={friends.includes(f)} onPress={() => setFriends((l) => (l.includes(f) ? l.filter((x) => x !== f) : [...l, f]))} />
            ))}
          </ChoiceGroup>
          <Txt v="caption" style={{ marginTop: space.sm }}>{tr('Amis d’exemple. Tes vrais contacts arriveront avec ton accord.')}</Txt>
        </ScrollView>
        <View style={st.foot}>
          <Button label={friends.length ? tr('Envoyer l\'invitation à {0} ami{1}', friends.length, friends.length > 1 ? 's' : '') : tr('Créer le plan')} onPress={save} disabled={!ok} />
          <Button kind="secondary" label={tr('Créer et inviter par WhatsApp')} onPress={saveAndShare} disabled={!ok} style={{ marginTop: space.sm }} />
          <Button kind="link" label={tr('Annuler')} onPress={() => router.back()} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: space.xl },
  noPhone: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: space.lg, backgroundColor: colors.surface, borderRadius: 22, padding: 16 },
  foot: { paddingHorizontal: space.xl, paddingBottom: space.sm },
});
