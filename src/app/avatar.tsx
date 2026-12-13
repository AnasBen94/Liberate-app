import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarView, useMyAvatar } from '@/components/avatar';
import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { PressableScale } from '@/components/motion';
import { Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { CATEGORIES, NONE, capFits, isLocked, nextUnlock, randomAvatar, swatchColor, type AvatarConfig, type Category } from '@/lib/avatar';
import { success, tap } from '@/lib/device';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { bouncy } from '@/theme/motion';
import { tr } from '@/i18n/tr';

/**
 * Éditeur d'avatar, façon Duolingo : aperçu en grand, catégories en onglets,
 * vignettes qui montrent chaque choix sur ton propre avatar (style Notionists). Certains objets se débloquent en montant de niveau.
 */
export default function AvatarEditor() {
  const { width } = useWindowDimensions();
  const { config: initial } = useMyAvatar();
  const profile = useApp((s) => s.profile);
  const level = useApp((s) => s.level);
  const updateProfile = useApp((s) => s.updateProfile);
  const [cfg, setCfg] = useState<AvatarConfig>(initial);
  const [cat, setCat] = useState<Category['id']>('hair');
  const category = CATEGORIES.find((c) => c.id === cat)!;
  const next = nextUnlock(level);

  // Petit rebond de l'aperçu à chaque changement.
  const pop = useSharedValue(1);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const bounce = () => pop.set(withSequence(withTiming(0.94, { duration: 80 }), withSpring(1, bouncy)));

  const choose = (value: string | number, locked: boolean) => {
    if (locked) return;
    tap();
    // Une coiffure trop volumineuse retire la casquette (elle ne tiendrait pas dessus).
    setCfg((c) => {
      const next = { ...c, [cat]: value };
      return capFits(next.hair) ? next : { ...next, accessory: NONE };
    });
    bounce();
  };
  const shuffle = () => {
    success();
    setCfg(randomAvatar(String(Date.now()), level));
    bounce();
  };
  const save = () => {
    success();
    updateProfile({ ...profile, avatar: cfg });
    track('avatar_saved', { hair: cfg.hair, body: cfg.body, eyes: cfg.eyes });
    router.back();
  };

  const tile = Math.floor((width - space.lg * 2 - 12 * 3) / 4);

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer sans enregistrer')} onPress={() => router.back()} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="close" size={20} />
        </Pressable>
        <Txt v="h2">{tr('Mon avatar')}</Txt>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Avatar au hasard')} onPress={shuffle} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="dice" size={20} />
        </Pressable>
      </View>

      <View style={st.previewWrap}>
        <Animated.View style={popStyle}>
          <AvatarView config={cfg} size={176} ring={{ color: colors.white, width: 5 }} />
        </Animated.View>
        <Txt v="small" style={{ marginTop: space.sm }}>{tr('Niveau  {0}{1}', level, next ? tr(' · nouveaux objets au niveau {0}', next) : tr(' · tout est débloqué'))}</Txt>
      </View>

      <ScrollView horizontal style={{ flexGrow: 0 }} contentContainerStyle={st.tabs} showsHorizontalScrollIndicator={false}>
        {CATEGORIES.map((c) => {
          const on = c.id === cat;
          return (
            <Pressable key={c.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tap(); setCat(c.id); }} style={[st.tab, glassHost, on && st.tabOn]}>
              {on ? null : <GlassBg />}
              <Txt v="label" style={[{ fontFamily: fonts.semibold }, on && { color: colors.white }]}>{c.label}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={st.grid} showsVerticalScrollIndicator={false}>
        <Animated.View key={cat} entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)} style={st.gridInner}>
          {category.options.map((o) => {
            // La casquette ne s'affiche qu'avec une coiffure courte.
            const noCap = cat === 'accessory' && o.value !== NONE && !capFits(cfg.hair);
            const locked = isLocked(o, level) || noCap;
            const on = cfg[cat] === o.value;
            const sw = category.kind === 'color' ? swatchColor(cat, o.value as number) : undefined;
            return (
              <PressableScale
                key={String(o.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: locked }}
                accessibilityLabel={noCap ? tr('{0}, pas avec cette coiffure', o.label) : locked ? tr('{0}, débloqué au niveau {1}', o.label, o.level) : o.label}
                haptic={false}
                onPress={() => choose(o.value, locked)}
                style={[st.option, { width: tile }]}
              >
                {sw ? (
                  <View style={[st.swatch, { width: tile - 14, height: tile - 14, backgroundColor: sw }, on && st.selected]} />
                ) : (
                  <View style={[st.thumb, on && st.selected, locked && { opacity: 0.45 }]}>
                    <AvatarView config={{ ...cfg, [cat]: o.value }} size={tile - 14} frame={category.face ? 'face' : 'bust'} />
                  </View>
                )}
                {noCap ? (
                  <View style={st.lock}>
                    <Txt v="caption" style={st.lockText}>{tr('Coiffure courte')}</Txt>
                  </View>
                ) : locked ? (
                  <View style={st.lock}>
                    <Glyph name="lock" size={12} color={colors.white} />
                    <Txt v="caption" style={st.lockText}>{tr('Niv. {0}', o.level)}</Txt>
                  </View>
                ) : on ? (
                  <View style={st.check}>
                    <Glyph name="check" size={12} color={colors.white} strokeWidth={3} />
                  </View>
                ) : null}
                <Txt v="caption" style={[st.label, locked && { opacity: 0.5 }]} numberOfLines={1}>{o.label}</Txt>
              </PressableScale>
            );
          })}
        </Animated.View>
      </ScrollView>

      <View style={st.foot}>
        <PressableScale accessibilityRole="button" onPress={save} style={st.cta}>
          <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 16 }}>{tr('Enregistrer')}</Txt>
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  previewWrap: { alignItems: 'center', paddingVertical: space.md },
  tabs: { gap: 8, paddingHorizontal: space.lg, paddingBottom: space.sm },
  tab: { paddingHorizontal: 16, minHeight: 40, borderRadius: 999, justifyContent: 'center' },
  tabOn: { backgroundColor: colors.dark },
  grid: { paddingHorizontal: space.lg, paddingBottom: 120, paddingTop: space.sm },
  gridInner: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  option: { alignItems: 'center' },
  thumb: { borderRadius: 999, borderWidth: 3, borderColor: 'transparent', padding: 2 },
  swatch: { borderRadius: 999, borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)', margin: 2 },
  selected: { borderColor: colors.brand },
  check: { position: 'absolute', top: 2, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  lock: { position: 'absolute', top: 2, right: 0, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  lockText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 10, lineHeight: 13 },
  label: { marginTop: 4, color: colors.ink, textAlign: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingBottom: space.lg, paddingTop: space.sm },
  cta: { backgroundColor: colors.brand, borderRadius: 999, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
});
