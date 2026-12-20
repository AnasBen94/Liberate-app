import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { MemojiView } from '@/components/memoji';
import { Button, Txt } from '@/components/ui';
import { tr } from '@/i18n/tr';
import { track } from '@/lib/analytics';
import { success, tap } from '@/lib/device';
import { colorAt } from '@/lib/identity';
import {
  BEARDS,
  BROWS,
  EYES,
  EYE_COLORS,
  GLASSES,
  HAIRS,
  HAIR_COLORS,
  HEADWEAR,
  MOUTHS,
  SKINS,
  TOP_COLORS,
  hairColorUnlocked,
  hashString,
  randomMemoji,
  type Memoji,
} from '@/lib/memoji';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

type Tab = 'skin' | 'hair' | 'hairColor' | 'eyes' | 'eyeColor' | 'brows' | 'mouth' | 'beard' | 'glasses' | 'headwear' | 'top';

const TABS: { id: Tab; label: () => string }[] = [
  { id: 'skin', label: () => tr('Peau') },
  { id: 'hair', label: () => tr('Coiffure') },
  { id: 'hairColor', label: () => tr('Couleur des cheveux') },
  { id: 'eyes', label: () => tr('Yeux') },
  { id: 'eyeColor', label: () => tr('Couleur des yeux') },
  { id: 'brows', label: () => tr('Sourcils') },
  { id: 'mouth', label: () => tr('Bouche') },
  { id: 'beard', label: () => tr('Barbe') },
  { id: 'glasses', label: () => tr('Lunettes') },
  { id: 'headwear', label: () => tr('Couvre-chef') },
  { id: 'top', label: () => tr('Haut') },
];

const LABELS: Record<string, () => string> = {
  short: () => tr('Courte'),
  buzz: () => tr('Très courte'),
  quiff: () => tr('Houppette'),
  curly: () => tr('Bouclée'),
  afro: () => tr('Afro'),
  long: () => tr('Longue'),
  bob: () => tr('Carré'),
  bun: () => tr('Chignon'),
  braids: () => tr('Tresses'),
  bald: () => tr('Rasée'),
  open: () => tr('Ouverts'),
  lashes: () => tr('Avec cils'),
  happy: () => tr('Rieurs'),
  wink: () => tr('Clin d’œil'),
  sleepy: () => tr('Paupières tombantes'),
  soft: () => tr('Arrondis'),
  straight: () => tr('Droits'),
  raised: () => tr('Hauts'),
  thick: () => tr('Épais'),
  smile: () => tr('Sourire'),
  grin: () => tr('Grand sourire'),
  laugh: () => tr('Éclat de rire'),
  smirk: () => tr('En coin'),
  calm: () => tr('Calme'),
  o: () => tr('Surpris'),
  none: () => tr('Aucun'),
  stubble: () => tr('Barbe de trois jours'),
  mustache: () => tr('Moustache'),
  goatee: () => tr('Bouc'),
  full: () => tr('Barbe'),
  round: () => tr('Rondes'),
  square: () => tr('Carrées'),
  sun: () => tr('Solaires'),
  cap: () => tr('Casquette'),
  beanie: () => tr('Bonnet'),
  hijab: () => tr('Voile'),
};

const SHAPES: Partial<Record<Tab, readonly string[]>> = {
  hair: HAIRS,
  eyes: EYES,
  brows: BROWS,
  mouth: MOUTHS,
  beard: BEARDS,
  glasses: GLASSES,
  headwear: HEADWEAR,
};

/**
 * Mon avatar : un visage dessiné, façon Memoji, qui remplace la photo si on le choisit.
 * Tout est gratuit ; quelques couleurs de cheveux se débloquent en montant de niveau.
 */
export default function AvatarScreen() {
  const profile = useApp((s) => s.profile);
  const level = useApp((s) => s.level);
  const updateIdentity = useApp((s) => s.updateIdentity);
  const [draft, setDraft] = useState<Memoji>(() => profile.memoji ?? randomMemoji(hashString(profile.prenom || 'liberate')));
  const [tab, setTab] = useState<Tab>('skin');
  const bg = colorAt(profile.color ?? 0);

  const set = (patch: Partial<Memoji>) => {
    tap();
    setDraft((d) => ({ ...d, ...patch }));
  };

  const save = () => {
    updateIdentity({ memoji: draft, picMode: 'avatar' });
    success();
    track('avatar_saved', { hair: draft.hair, headwear: draft.headwear });
    router.back();
  };

  const swatches = (list: readonly string[], key: 'skin' | 'eyeColor' | 'top' | 'hairColor') => (
    <View style={st.swatches}>
      {list.map((c, i) => {
        const open = key !== 'hairColor' || hairColorUnlocked(i, level);
        const on = draft[key] === i;
        const lock = HAIR_COLORS[i]?.level;
        return (
          <Pressable
            key={c + i}
            accessibilityRole="button"
            accessibilityState={{ selected: on, disabled: !open }}
            accessibilityLabel={open ? tr('Couleur {0}', i + 1) : tr('Couleur {0}, débloquée au niveau {1}', i + 1, lock)}
            disabled={!open}
            onPress={() => set({ [key]: i } as Partial<Memoji>)}
            style={[st.swatch, { backgroundColor: c }, c === '#FFFFFF' && st.swatchLight, on && st.swatchOn, !open && { opacity: 0.35 }]}
          >
            {!open ? <Text style={st.lock}>{lock}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );

  const shapes = SHAPES[tab];

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={() => router.back()} style={st.icon}>
          <Glyph name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text accessibilityRole="header" style={st.title}>{tr('Mon avatar')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Avatar au hasard')}
          onPress={() => set(randomMemoji())}
          style={st.icon}
        >
          <Glyph name="dice" size={22} color={colors.ink} />
        </Pressable>
      </View>

      <View style={st.preview} accessible accessibilityLabel={tr('Aperçu de ton avatar')}>
        <View style={[st.big, { backgroundColor: bg }]}>
          <MemojiView memoji={draft} size={168} />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.tabs} style={{ flexGrow: 0 }}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => (tap(), setTab(t.id))} style={[st.tab, on && st.tabOn]}>
              <Text style={[st.tabText, on && { color: colors.white }]}>{t.label()}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={st.body}>
        {shapes ? (
          <View style={st.grid}>
            {shapes.map((v) => {
              const on = draft[tab as keyof Memoji] === v;
              const look = { ...draft, [tab]: v } as Memoji;
              return (
                <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={LABELS[v]?.() ?? v} onPress={() => set({ [tab]: v } as Partial<Memoji>)} style={st.cell}>
                  <View style={[st.thumb, { backgroundColor: bg }, on && st.thumbOn]}>
                    <MemojiView memoji={look} size={68} />
                  </View>
                  <Text style={[st.cellText, on && { fontFamily: fonts.semibold }]} numberOfLines={2}>{LABELS[v]?.() ?? v}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {tab === 'skin' ? (
          <>
            {swatches(SKINS, 'skin')}
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: draft.freckles }} onPress={() => set({ freckles: !draft.freckles })} style={[st.toggle, draft.freckles && st.tabOn]}>
              <Text style={[st.tabText, draft.freckles && { color: colors.white }]}>{tr('Taches de rousseur')}</Text>
            </Pressable>
          </>
        ) : null}
        {tab === 'hairColor' ? (
          <>
            {swatches(HAIR_COLORS.map((c) => c.color), 'hairColor')}
            <Txt v="small" style={{ color: colors.muted }}>{tr('Les couleurs vives se débloquent en montant de niveau.')}</Txt>
          </>
        ) : null}
        {tab === 'eyeColor' ? swatches(EYE_COLORS, 'eyeColor') : null}
        {tab === 'top' ? (
          <>
            {swatches(TOP_COLORS, 'top')}
            <Txt v="small" style={{ color: colors.muted }}>{tr('Aussi la couleur du voile, du bonnet et de la casquette.')}</Txt>
          </>
        ) : null}
      </ScrollView>

      <View style={st.foot}>
        <Button label={tr('Utiliser cet avatar')} onPress={save} />
        <Txt v="small" style={{ color: colors.muted, textAlign: 'center' }}>{tr('Visible par tes amis à la place de ta photo.')}</Txt>
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  preview: { alignItems: 'center', paddingVertical: space.md },
  big: { width: 184, height: 184, borderRadius: 92, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  tabs: { paddingHorizontal: space.lg, gap: 8, paddingBottom: space.md },
  tab: { minHeight: 40, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  tabOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  tabText: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  body: { paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { width: 76, alignItems: 'center', gap: 4 },
  thumb: { width: 72, height: 72, borderRadius: 36, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  thumbOn: { borderColor: colors.ink },
  cellText: { fontFamily: fonts.regular, fontSize: 12, color: colors.ink, textAlign: 'center' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  swatchLight: { borderWidth: 1, borderColor: colors.line },
  swatchOn: { borderWidth: 3, borderColor: colors.ink },
  lock: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  toggle: { alignSelf: 'flex-start', minHeight: 44, borderRadius: 999, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  foot: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: 6 },
});
