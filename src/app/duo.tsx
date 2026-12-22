import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { FriendPic } from '@/components/profilePic';
import { Button } from '@/components/ui';
import { DuoRow } from '@/features/duo/DuoCard';
import { useDuoActions } from '@/features/duo/sync';
import { InviteSheet } from '@/features/social/sheets';
import { track } from '@/lib/analytics';
import { success, tap, warn } from '@/lib/device';
import { DUO_MAX, DUO_QUESTS, DUO_QUEST_IDS, type DuoQuestId } from '@/lib/duo';
import type { DuoError } from '@/lib/social/types';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr } from '@/i18n/tr';

const ERRORS: Record<DuoError, string> = {
  not_friend: tr('Vous n’êtes plus amis sur Liberate.'),
  exists: tr('Vous avez déjà une quête à deux, ou une proposition en attente.'),
  limit: tr('Trois duos à la fois, c’est le maximum : mieux vaut en tenir un que cinq.'),
  invalid: tr('Cette quête n’existe plus.'),
  network: tr('Pas de réseau. Réessaie dans un moment.'),
};

/** « À deux » : choisir un ami, choisir une petite quête, proposer. Et arrêter un duo quand on veut. */
export default function DuoScreen() {
  const { api, refresh, leave } = useDuoActions();
  const duos = useApp((s) => s.duos);
  const friends = useApp((s) => s.friends);
  const [friendId, setFriendId] = useState<string | null>(null);
  const [quest, setQuest] = useState<DuoQuestId>('marche');
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  useFocusEffect(useCallback(() => void refresh(), [refresh]));

  const free = friends.filter((f) => !duos.some((d) => d.friendId === f.id));
  const friend = free.find((f) => f.id === friendId) ?? null;
  const full = duos.filter((d) => d.status === 'active' || d.mine).length >= DUO_MAX;

  const propose = async () => {
    if (!api || !friend) return;
    setBusy(true);
    const r = await api.proposeDuo(friend.id, quest);
    await refresh();
    setBusy(false);
    if (!r.ok) {
      warn();
      setMsg({ text: ERRORS[r.error], bad: true });
      return;
    }
    track('duo_proposed', { quest });
    success();
    setFriendId(null);
    setMsg({ text: tr('C’est proposé à {0}. Vous commencez dès que c’est accepté.', friend.prenom || friend.pseudo || tr('Ton ami')), bad: false });
  };

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Text accessibilityRole="header" style={st.title}>{tr('À deux')}</Text>
      </View>
      <ScrollView contentContainerStyle={st.body}>
        <Text style={st.lead}>{tr('Une petite quête par jour, chacun de son côté. Votre série avance quand vous l’avez faite tous les deux. Un jour manqué par semaine ne casse rien.')}</Text>

        {duos.map((d) => {
          const f = friends.find((x) => x.id === d.friendId);
          if (!f) return null;
          const answering = d.status === 'pending' && !d.mine;
          return (
            <View key={d.id} style={st.card}>
              <DuoRow
                d={d}
                friend={f}
                onStop={
                  answering
                    ? undefined
                    : async () => {
                        tap();
                        const ok = await leave(d);
                        setMsg(ok ? { text: tr('C’est arrêté. Rien n’est envoyé à l’autre personne.'), bad: false } : { text: ERRORS.network, bad: true });
                      }
                }
              />
            </View>
          );
        })}

        {!api ? (
          <Text style={st.lead}>{tr('Il faut un compte pour faire une quête avec un ami.')}</Text>
        ) : friends.length === 0 ? (
          <View style={st.card}>
            <Text style={st.h}>{tr('Il te faut un ami')}</Text>
            <Text style={st.text}>{tr('Envoie ton code à quelqu’un que tu connais, par WhatsApp ou comme tu veux. Vous pourrez commencer dès aujourd’hui.')}</Text>
            <Button label={tr('Inviter un ami')} onPress={() => setInvite(true)} />
          </View>
        ) : full ? (
          <Text style={st.text}>{ERRORS.limit}</Text>
        ) : free.length ? (
          <>
            <Text accessibilityRole="header" style={st.h}>{tr('Avec qui ?')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -space.xl }} contentContainerStyle={st.friends}>
              {free.map((f) => {
                const on = f.id === friendId;
                return (
                  <Pressable key={f.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={f.prenom || f.pseudo || ''} onPress={() => (tap(), setFriendId(f.id), setMsg(null))} style={[st.friend, on && st.friendOn]}>
                    <FriendPic friend={f} size={56} />
                    <Text style={[st.friendName, on && { color: colors.onBrand }]} numberOfLines={1}>{f.prenom || f.pseudo}</Text>
                  </Pressable>
                );
              })}
              <Pressable accessibilityRole="button" accessibilityLabel={tr('Inviter un ami')} onPress={() => (tap(), setInvite(true))} style={st.friend}>
                <View style={st.plus}><Glyph name="userPlus" size={24} color={colors.accent} /></View>
                <Text style={st.friendName} numberOfLines={1}>{tr('Inviter')}</Text>
              </Pressable>
            </ScrollView>

            <Text accessibilityRole="header" style={st.h}>{tr('Quelle quête ?')}</Text>
            <View style={{ gap: 10 }}>
              {DUO_QUEST_IDS.map((id) => {
                const on = id === quest;
                return (
                  <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => (tap(), setQuest(id))} style={[st.quest, on && st.questOn]}>
                    <View style={{ flex: 1 }}>
                      <Text style={st.questTitle}>{DUO_QUESTS[id].title}</Text>
                      <Text style={st.text}>{DUO_QUESTS[id].detail}</Text>
                    </View>
                    <View style={[st.radio, on && st.radioOn]}>{on ? <Glyph name="check" size={14} color={colors.onBrand} strokeWidth={3} /> : null}</View>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <Button kind="secondary" label={tr('Inviter un autre ami')} onPress={() => setInvite(true)} />
        )}
      </ScrollView>
      <View style={st.foot}>
        {msg ? <Text style={[st.text, { color: msg.bad ? colors.danger : colors.success, textAlign: 'center' }]} accessibilityLiveRegion="polite">{msg.text}</Text> : null}
        {api && free.length && !full ? (
          <Button label={friend ? tr('Proposer à {0}', friend.prenom || friend.pseudo || '') : tr('Choisis un ami')} disabled={!friend} loading={busy} onPress={() => void propose()} />
        ) : null}
      </View>
      {api ? <InviteSheet api={api} visible={invite} onClose={() => setInvite(false)} onAdded={() => void refresh()} /> : null}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.xl, paddingVertical: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 30, color: colors.ink },
  body: { paddingHorizontal: space.xl, paddingBottom: 24, gap: 14 },
  lead: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted },
  h: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, color: colors.ink, marginTop: 6 },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  card: { backgroundColor: colors.surface, borderRadius: 24, padding: 16, gap: 12 },
  friends: { gap: 10, paddingHorizontal: space.xl },
  friend: { width: 92, alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: 24, paddingVertical: 14, paddingHorizontal: 6 },
  friendOn: { backgroundColor: colors.dark },
  friendName: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  plus: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  quest: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 22, padding: 16, borderWidth: 2, borderColor: colors.surface },
  questOn: { borderColor: colors.accent },
  questTitle: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.ink },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.handle, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.dark, borderColor: colors.accent },
  foot: { paddingHorizontal: space.xl, paddingBottom: 8, paddingTop: 8, gap: 8 },
});
