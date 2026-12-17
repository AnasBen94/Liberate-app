import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AvatarView, friendAvatar, useMyAvatar } from '@/components/avatar';
import { Glyph } from '@/components/brand';
import { tr } from '@/i18n/tr';
import { tap } from '@/lib/device';
import type { StoryGroup } from '@/lib/social';
import { colors, fonts } from '@/theme';

const SIZE = 64;

/**
 * Rangée de stories en haut de l'onglet Amis : ma story (ou « + » pour en publier une), puis mes amis.
 * Cercle violet : pas encore vue ; petite coupe : il y a une quête validée.
 */
export function StoriesRow({ mine, friends }: { mine: StoryGroup | null; friends: StoryGroup[] }) {
  const me = useMyAvatar();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row} style={st.scroll}>
      <View style={st.item}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={mine ? tr('Voir ma story') : tr('Publier une story')}
          onPress={() => {
            tap();
            if (mine) router.push({ pathname: '/story/[id]', params: { id: 'me' } });
            else router.push('/story-new');
          }}
          style={[st.ring, mine ? st.ringSeen : st.ringNone]}
        >
          <AvatarView config={me.config} size={SIZE - 8} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Publier une story')} onPress={() => (tap(), router.push('/story-new'))} style={st.plus} hitSlop={6}>
          <Glyph name="plus" size={14} color={colors.white} />
        </Pressable>
        <Text style={st.name} numberOfLines={1}>{tr('Ta story')}</Text>
      </View>

      {friends.map((g) => {
        const name = g.friend?.prenom ?? '';
        return (
          <Pressable
            key={g.userId}
            accessibilityRole="button"
            accessibilityLabel={g.unseen ? tr('Story de {0}, nouvelle', name) : tr('Story de {0}', name)}
            onPress={() => (tap(), router.push({ pathname: '/story/[id]', params: { id: g.userId } }))}
            style={st.item}
          >
            <View style={[st.ring, g.unseen ? st.ringNew : st.ringSeen]}>
              <AvatarView config={friendAvatar(g.friend?.pseudo ?? name)} size={SIZE - 8} />
            </View>
            {g.hasQuest ? (
              <View style={st.quest}>
                <Glyph name="trophy" size={12} color={colors.white} />
              </View>
            ) : null}
            <Text style={[st.name, g.unseen && { color: colors.ink, fontFamily: fonts.semibold }]} numberOfLines={1}>{name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  row: { paddingHorizontal: 16, gap: 14 },
  item: { width: SIZE + 4, alignItems: 'center' },
  ring: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 3, overflow: 'hidden', backgroundColor: colors.white },
  ringNew: { borderColor: colors.brand },
  ringSeen: { borderColor: colors.line },
  ringNone: { borderColor: 'transparent' },
  plus: { position: 'absolute', top: SIZE - 22, right: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.dark, borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  quest: { position: 'absolute', top: SIZE - 20, right: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: '#1F9D57', borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 6, fontFamily: fonts.regular, fontSize: 12, color: colors.muted, maxWidth: SIZE + 4, textAlign: 'center' },
});
