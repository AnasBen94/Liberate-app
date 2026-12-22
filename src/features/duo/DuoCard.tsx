import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { FriendPic, MyPic } from '@/components/profilePic';
import { success, tap, warn } from '@/lib/device';
import { DUO_QUESTS, DUO_WORDS, duoQuestId, duoStreak, nudgeOpen, type Duo } from '@/lib/duo';
import { localDay } from '@/lib/progression';
import { socialEnabled } from '@/lib/social';
import type { Friend } from '@/lib/social/types';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

import { useDuoActions } from './sync';

/** Les deux photos qui se chevauchent : la mienne et celle de l'ami. */
export function DuoPics({ friend, size = 40, ring = colors.surface }: { friend: Friend; size?: number; ring?: string }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      <MyPic size={size} ring={ring} showLevel={false} />
      <FriendPic friend={{ ...friend, level: null }} size={size} ring={ring} style={{ marginLeft: -size * 0.3 }} />
    </View>
  );
}

/** Où on en est, sans jamais pointer la personne qui n'a pas encore fait la sienne. */
function stateText(d: Duo, name: string) {
  if (d.status === 'pending') return d.mine ? tr('Proposée à {0}. On attend sa réponse.', name) : tr('{0} te propose cette quête à deux.', name);
  if (d.meToday && d.friendToday) return d.word ? tr('{0} : « {1} »', name, DUO_WORDS[d.word]) : tr('Faite à deux aujourd’hui.');
  if (d.meToday) return tr('Ta part est faite. {0} a jusqu’à ce soir.', name);
  if (d.friendToday) return tr('{0} a déjà fait la sienne.', name);
  return tr('Avec {0}. Chacun la fait de son côté.', name);
}

export function DuoRow({ d, friend, onStop }: { d: Duo; friend: Friend; onStop?: () => void }) {
  const { answer, nudge } = useDuoActions();
  const showStreaks = useApp((s) => s.settings.showStreaks);
  const nudged = useApp((s) => s.duoNudge[d.id] === localDay());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = friend.prenom || friend.pseudo || tr('Ton ami');
  const quest = DUO_QUESTS[d.quest];
  const streak = duoStreak(d.meToday && d.friendToday ? [...d.days, localDay()] : d.days, localDay());
  const both = d.meToday && d.friendToday;
  const run = async (f: () => Promise<boolean>) => {
    tap();
    setBusy(true);
    const ok = await f();
    setBusy(false);
    setFailed(!ok);
    if (ok) success();
    else warn();
  };
  return (
    <View style={st.row}>
      <View style={st.top}>
        <DuoPics friend={friend} />
        <View style={{ flex: 1 }}>
          <Text style={st.title} numberOfLines={2}>{quest.title}</Text>
          <Text style={st.sub} numberOfLines={3}>{stateText(d, name)}</Text>
        </View>
        {showStreaks && d.status === 'active' && streak > 0 ? (
          <View style={st.streak} accessibilityLabel={tr('Série à deux : {0} jours', streak)}>
            <Glyph name="flame" size={14} color={colors.accent} />
            <Text style={st.streakText}>{streak}</Text>
          </View>
        ) : null}
      </View>
      {failed ? <Text style={[st.sub, { color: colors.danger }]} accessibilityLiveRegion="polite">{tr('Pas de réseau. Réessaie dans un moment.')}</Text> : null}
      {onStop ? (
        <View style={st.actions}>
          <Action label={d.status === 'pending' && d.mine ? tr('Annuler la proposition') : tr('Arrêter ce duo')} onPress={onStop} />
        </View>
      ) : d.status === 'pending' && !d.mine ? (
        <View style={st.actions}>
          <Action label={tr('Refuser')} disabled={busy} onPress={() => void run(() => answer(d, false))} />
          <Action label={tr('Accepter')} main disabled={busy} onPress={() => void run(() => answer(d, true))} />
        </View>
      ) : d.status === 'active' && !d.meToday ? (
        <View style={st.actions}>
          <Action label={tr('J\'y vais')} main onPress={() => (tap(), router.push({ pathname: '/quest/[id]', params: { id: duoQuestId(d.id) } }))} />
        </View>
      ) : d.status === 'active' && !both && nudgeOpen(new Date()) ? (
        <View style={st.actions}>
          <Action label={nudged ? tr('Message envoyé') : tr('Encourager {0}', name)} disabled={busy || nudged} onPress={() => void run(() => nudge(d))} />
        </View>
      ) : null}
    </View>
  );
}

function Action({ label, onPress, main, disabled }: { label: string; onPress: () => void; main?: boolean; disabled?: boolean }) {
  return (
    <PressableScale scaleTo={0.97} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[st.btn, main && st.btnMain, disabled && { opacity: 0.55 }]}>
      <Text style={[st.btnText, main && { color: colors.onBrand }]} numberOfLines={1}>{label}</Text>
    </PressableScale>
  );
}

/**
 * « À deux » : les quêtes partagées avec un ami, ou l'invitation à en commencer une.
 * Rien ne s'affiche sans compte ou quand les amis sont désactivés.
 */
export function DuoCard() {
  const { api } = useDuoActions();
  const duos = useApp((s) => s.duos);
  const friends = useApp((s) => s.friends);
  if (!socialEnabled || !api) return null;
  const rows = duos
    .map((d) => ({ d, friend: friends.find((f) => f.id === d.friendId) }))
    .filter((x): x is { d: Duo; friend: Friend } => !!x.friend)
    // D'abord ce qui attend une réponse, puis ce qui reste à faire, puis le reste.
    .sort((a, b) => rank(a.d) - rank(b.d));
  return (
    <View style={st.card}>
      <View style={st.head}>
        <Text style={st.head1} accessibilityRole="header">{tr('À deux')}</Text>
        {rows.length ? (
          <PressableScale accessibilityRole="button" accessibilityLabel={tr('Gérer mes quêtes à deux')} onPress={() => (tap(), router.push('/duo'))} style={st.manage}>
            <Text style={st.manageText}>{tr('Gérer')}</Text>
          </PressableScale>
        ) : null}
      </View>
      {rows.length ? (
        rows.map(({ d, friend }, i) => (
          <View key={d.id} style={i ? st.sep : undefined}>
            <DuoRow d={d} friend={friend} />
          </View>
        ))
      ) : (
        <>
          <Text style={st.sub}>{tr('Une petite quête par jour avec un ami. Votre série avance quand vous l’avez faite tous les deux.')}</Text>
          <Action label={tr('Choisir un ami')} main onPress={() => (tap(), router.push('/duo'))} />
        </>
      )}
    </View>
  );
}

const rank = (d: Duo) => (d.status === 'pending' ? (d.mine ? 3 : 0) : d.meToday ? 2 : 1);

const st = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 28, padding: 18, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  head1: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, color: colors.ink },
  manage: { minHeight: 44, marginVertical: -10, paddingLeft: 16, justifyContent: 'center' },
  manageText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.accent },
  row: { gap: 12 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  streakText: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent },
  actions: { flexDirection: 'row', gap: 10 },
  btn: { flexGrow: 1, flexShrink: 1, minHeight: 48, borderRadius: 999, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnMain: { backgroundColor: colors.dark },
  btnText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
});
