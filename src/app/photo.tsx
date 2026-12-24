import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { MyPic } from '@/components/profilePic';
import { Txt } from '@/components/ui';
import { PortraitPicker } from '@/features/profile/PortraitPicker';
import { deleteLocalPhoto, openPhoneSettings, pickProfilePhoto, removeProfilePhoto, uploadProfilePhoto } from '@/features/profile/photo';
import { tr } from '@/i18n/tr';
import { track } from '@/lib/analytics';
import { success, tap, warn } from '@/lib/device';
import { effectiveMode, type PicMode } from '@/lib/memoji';
import type { PortraitId } from '@/lib/portraits';
import { PROFILE_COLORS, TITLES, colorUnlocked, photoErrorText, stageLabel, stageOf, titleFor } from '@/lib/identity';
import { isMinorProfile, useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

/**
 * Photo et style : ce qui s'affiche (avatar façon Memoji, photo ou initiale sur une couleur), couleur et titre. Les couleurs et
 * titres se débloquent en montant de niveau ; rien ne s'achète.
 */
export default function PhotoScreen() {
  const profile = useApp((s) => s.profile);
  const level = useApp((s) => s.level);
  const userId = useApp((s) => s.userId);
  const updateIdentity = useApp((s) => s.updateIdentity);
  const minor = isMinorProfile(profile);
  const [busy, setBusy] = useState<null | 'check' | 'remove'>(null);
  const [error, setError] = useState<{ text: string; settings: boolean } | null>(null);
  const hasPhoto = !!(profile.photo || profile.photoPath);
  const hasAvatar = !!(profile.portrait || profile.memoji || profile.avatarImage || profile.avatarPath);
  // Le choix affiché : celui enregistré, sinon ce que voient les amis aujourd'hui.
  const mode: PicMode = profile.picMode ?? effectiveMode(null, { photo: hasPhoto, memoji: hasAvatar });

  const chooseMode = (m: PicMode) => {
    tap();
    setError(null);
    updateIdentity({ picMode: m });
    track('pic_mode', { mode: m });
  };

  // Un avatar 3D prêt à choisir : rien à envoyer, l'image est déjà dans l'appli de chacun.
  const pickPortrait = (portrait: PortraitId) => {
    setError(null);
    updateIdentity({ portrait, picMode: 'avatar' });
    success();
    track('avatar_saved', { portrait: true });
  };

  const choose = async (from: 'camera' | 'library') => {
    tap();
    setError(null);
    const picked = await pickProfilePhoto(from);
    if (!picked.ok) {
      if (picked.reason !== 'canceled') {
        warn();
        setError({ text: photoErrorText(picked.reason), settings: picked.reason === 'settings' });
      }
      return;
    }
    setBusy('check');
    const res = await uploadProfilePhoto(picked.uri, userId);
    setBusy(null);
    if (!res.ok) {
      deleteLocalPhoto(picked.uri);
      warn();
      setError({ text: photoErrorText(res.reason), settings: false });
      track('profile_photo', { result: res.reason });
      return;
    }
    deleteLocalPhoto(profile.photo);
    updateIdentity({ photo: picked.uri, photoPath: res.path, picMode: 'photo' });
    success();
    track('profile_photo', { result: 'ok' });
  };

  const remove = async () => {
    tap();
    setError(null);
    setBusy('remove');
    const ok = await removeProfilePhoto(userId);
    setBusy(null);
    if (!ok) {
      warn();
      setError({ text: photoErrorText('network'), settings: false });
      return;
    }
    deleteLocalPhoto(profile.photo);
    updateIdentity({ photo: null, photoPath: null });
  };

  const stage = stageOf(level);

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={() => router.back()} style={st.icon}>
          <Glyph name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text accessibilityRole="header" style={st.title}>{tr('Photo et style')}</Text>
        <View style={st.icon} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 40 }}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <MyPic size={132} badge />
          <Txt v="h2">{profile.prenom || tr('Toi')}</Txt>
          <Txt v="label" style={{ color: colors.accent }}>{titleFor(profile.title, level)}</Txt>
          <Txt v="small">{tr('Cadre {0} · niveau {1}', stageLabel(stage), level)}</Txt>
        </View>

        <View style={st.modes} accessibilityRole="radiogroup" accessibilityLabel={tr('Ce que voient tes amis')}>
          {([
            ['avatar', tr('Avatar')],
            ['photo', tr('Photo')],
            ['initial', tr('Initiale')],
          ] as const).map(([m, label]) => {
            const on = mode === m;
            return (
              <Pressable key={m} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => chooseMode(m)} style={[st.mode, on && st.modeOn]}>
                <Text style={[st.modeText, on && { color: colors.onBrand }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        {mode === 'avatar' ? (
          <View style={{ gap: 10 }}>
            <PortraitPicker value={profile.portrait ?? null} onPick={pickPortrait} color={profile.color ?? 0} />
            <Pressable accessibilityRole="button" onPress={() => (tap(), router.push('/avatar?scan=1'))} style={st.primary}>
              <Glyph name="scan" size={20} color={colors.onBrand} />
              <Text style={st.primaryText}>{tr('Un avatar qui me ressemble')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => (tap(), router.push('/avatar'))} style={st.secondary}>
              <Glyph name="pencil" size={20} color={colors.ink} />
              <Text style={st.secondaryText}>{hasAvatar ? tr('Modifier mon avatar') : tr('Créer mon avatar')}</Text>
            </Pressable>
            <Txt v="small" style={{ color: colors.muted }}>{tr('Choisis un avatar 3D, ou fais le tien dans l’atelier. Seul l’avatar est partagé avec tes amis.')}</Txt>
          </View>
        ) : null}

        {mode === 'initial' ? (
          <Txt v="small" style={{ color: colors.muted }}>{tr('Ton initiale sur ta couleur, avec ton cadre de niveau. Simple et discret.')}</Txt>
        ) : null}

        {mode === 'photo' ? (
        <View style={{ gap: 10 }}>
          <Pressable accessibilityRole="button" disabled={!!busy} onPress={() => void choose('camera')} style={[st.primary, busy && { opacity: 0.5 }]}>
            <Glyph name="camera" size={20} color={colors.onBrand} />
            <Text style={st.primaryText}>{tr('Prendre une photo')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={!!busy} onPress={() => void choose('library')} style={[st.secondary, busy && { opacity: 0.5 }]}>
            <Glyph name="image" size={20} color={colors.ink} />
            <Text style={st.secondaryText}>{tr('Choisir dans la galerie')}</Text>
          </Pressable>
          {hasPhoto ? (
            <Pressable accessibilityRole="button" disabled={!!busy} onPress={() => void remove()} style={st.link}>
              <Text style={st.linkText}>{tr('Retirer la photo')}</Text>
            </Pressable>
          ) : null}
          {busy ? (
            <View style={st.row} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.accent} />
              <Txt v="small">{busy === 'check' ? tr('Vérification de la photo…') : tr('Suppression…')}</Txt>
            </View>
          ) : null}
          {error ? (
            <View style={st.error} accessibilityLiveRegion="polite">
              <Txt v="small" style={{ color: colors.danger }}>{error.text}</Txt>
              {error.settings ? (
                <Pressable accessibilityRole="button" onPress={() => void openPhoneSettings()} style={st.link}>
                  <Text style={st.linkText}>{tr('Ouvrir les réglages')}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <Txt v="small" style={{ color: colors.muted }}>
            {minor
              ? tr('Ta photo est facultative. Elle n’est visible que par tes amis acceptés, jamais dans la recherche.')
              : tr('Ta photo n’est visible que par tes amis. Elle est vérifiée automatiquement avant d’être affichée.')}
          </Txt>
        </View>
        ) : null}

        <View style={{ gap: 10 }}>
          <Txt v="h3">{tr('Couleur')}</Txt>
          <Txt v="small" style={{ color: colors.muted }}>{tr('Le fond de ton avatar ou de ton initiale.')}</Txt>
          <View style={st.colors}>
            {PROFILE_COLORS.map((c, i) => {
              const open = colorUnlocked(i, level);
              const on = (profile.color ?? 0) === i;
              return (
                <Pressable
                  key={c.color}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: !open }}
                  accessibilityLabel={open ? tr('Couleur {0}', i + 1) : tr('Couleur {0}, débloquée au niveau {1}', i + 1, c.level)}
                  disabled={!open}
                  onPress={() => (tap(), updateIdentity({ color: i }))}
                  style={[st.swatch, { backgroundColor: open ? c.color : `${c.color}59` }, on && st.swatchOn]}
                >
                  {!open ? <Text style={st.lock}>{c.level}</Text> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Txt v="h3">{tr('Titre')}</Txt>
          <Txt v="small" style={{ color: colors.muted }}>{tr('Affiché sous ton prénom. Un nouveau titre à chaque niveau.')}</Txt>
          <View style={st.chips}>
            {TITLES.map((t) => {
              const open = t.level <= level;
              const on = titleFor(profile.title, level) === t.label() && open;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: !open }}
                  disabled={!open}
                  onPress={() => (tap(), updateIdentity({ title: t.id }))}
                  style={[st.chip, on && st.chipOn, !open && { opacity: 0.4 }]}
                >
                  <Text style={[st.chipText, on && { color: colors.onBrand }]}>{open ? t.label() : tr('Niveau {0}', t.level)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  primary: { minHeight: 54, borderRadius: 999, backgroundColor: colors.dark, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onBrand },
  secondary: { minHeight: 54, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, textDecorationLine: 'underline' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' },
  error: { backgroundColor: colors.surface, borderRadius: 16, padding: 12, gap: 4 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  swatchOn: { borderWidth: 3, borderColor: colors.ink },
  lock: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modes: { flexDirection: 'row', backgroundColor: colors.field, borderRadius: 999, padding: 4, gap: 4 },
  mode: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  modeOn: { backgroundColor: colors.dark },
  modeText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  chip: { minHeight: 40, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.dark, borderColor: colors.accent },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
});
