import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { takePhoto } from '@/features/social/media';
import { tr } from '@/i18n/tr';
import { success, tap, warn } from '@/lib/device';
import { localDay } from '@/lib/progression';
import { questsFor } from '@/lib/quests';
import { useSocial } from '@/lib/social';
import { STORY_XP, STORY_XP_PER_DAY, isMinorProfile, socialPrefs, useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

async function pickPhoto(): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.6, allowsEditing: true, aspect: [9, 16], exif: false }).catch(() => null);
  if (!r || r.canceled || !r.assets?.length) return null;
  return r.assets[0].uri;
}

/**
 * Publier une story (24 h, amis seulement). Liée à une quête validée aujourd'hui, elle est mise en avant
 * et rapporte plus d'XP ; une story libre en rapporte un peu. Les gains sont plafonnés par jour.
 */
export default function StoryNew() {
  const { quest: questParam } = useLocalSearchParams<{ quest?: string }>();
  const api = useSocial();
  const s = useApp();
  const prefs = socialPrefs(s.settings, isMinorProfile(s.profile));
  const rewardStory = useApp((x) => x.rewardStory);
  const done = useMemo(() => {
    if (!s.plan || s.day !== localDay()) return [];
    return questsFor(s.profile, s.plan, s.todayPlans(), { program: s.program, timetable: s.timetable }).filter((q) => s.done.includes(q.id));
  }, [s]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [questId, setQuestId] = useState<string | null>(questParam && done.some((q) => q.id === questParam) ? questParam : null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quest = done.find((q) => q.id === questId) ?? null;
  const kind = quest ? 'quest' : 'free';
  const used = s.storyXp.day === localDay() ? s.storyXp[kind] : 0;
  const xp = used < STORY_XP_PER_DAY[kind] ? STORY_XP[kind] : 0;

  const choose = async (from: 'camera' | 'library') => {
    tap();
    setError(null);
    const uri = from === 'camera' ? await takePhoto('back') : await pickPhoto();
    if (uri) setPhoto(uri);
    else if (from === 'camera') setError(tr('Pas de photo. Si l’appareil photo est bloqué, autorise-le dans les réglages du téléphone.'));
  };

  const post = async () => {
    if (!api || !photo) return;
    setBusy(true);
    setError(null);
    try {
      await api.postStory({ kind, fileUri: photo, caption: caption.slice(0, 140), questId: quest?.id, questTitle: quest?.title.slice(0, 80), xp: quest ? xp : undefined });
      rewardStory(kind);
      success();
      router.back();
    } catch {
      warn();
      setError(tr('Publication impossible. Vérifie ta connexion.'));
    }
    setBusy(false);
  };

  if (!prefs.stories) {
    return (
      <SafeAreaView style={[st.safe, { padding: space.xl, gap: space.lg, justifyContent: 'center' }]}>
        <Text style={st.title}>{tr('Les stories sont désactivées')}</Text>
        <Text style={st.text}>{tr('Tu peux les activer dans Réglages, rubrique Amis et séries.')}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/reglages')} style={st.primary}>
          <Text style={st.primaryText}>{tr('Ouvrir les réglages')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ alignItems: 'center', padding: 12 }}>
          <Text style={st.text}>{tr('Fermer')}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={() => router.back()} style={st.icon}>
          <Glyph name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text accessibilityRole="header" style={st.title}>{tr('Nouvelle story')}</Text>
        <View style={st.icon} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }} keyboardShouldPersistTaps="handled">
          {photo ? (
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Changer la photo')} onPress={() => void choose('camera')}>
              <Image source={{ uri: photo }} style={st.preview} contentFit="cover" />
            </Pressable>
          ) : (
            <View style={st.pickRow}>
              <Pressable accessibilityRole="button" onPress={() => void choose('camera')} style={st.pick}>
                <Glyph name="camera" size={28} color={colors.ink} />
                <Text style={st.pickText}>{tr('Prendre une photo')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => void choose('library')} style={st.pick}>
                <Glyph name="image" size={28} color={colors.ink} />
                <Text style={st.pickText}>{tr('Choisir une photo')}</Text>
              </Pressable>
            </View>
          )}

          <View style={{ gap: 8 }}>
            <Text style={st.label}>{tr('Une quête validée aujourd’hui ?')}</Text>
            <Text style={st.hint}>{tr('Une story de quête est mise en avant chez tes amis et rapporte plus d’XP.')}</Text>
            <View style={st.chips}>
              <Pressable accessibilityRole="button" accessibilityState={{ selected: !quest }} onPress={() => (tap(), setQuestId(null))} style={[st.chip, !quest && st.chipOn]}>
                <Text style={[st.chipText, !quest && st.chipTextOn]}>{tr('Story libre')}</Text>
              </Pressable>
              {done.map((q) => (
                <Pressable key={q.id} accessibilityRole="button" accessibilityState={{ selected: questId === q.id }} onPress={() => (tap(), setQuestId(q.id))} style={[st.chip, questId === q.id && st.chipOn]}>
                  <Text style={[st.chipText, questId === q.id && st.chipTextOn]} numberOfLines={1}>🏆 {q.title}</Text>
                </Pressable>
              ))}
            </View>
            {!done.length ? <Text style={st.hint}>{tr('Valide une quête pour partager une story de quête.')}</Text> : null}
          </View>

          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder={tr('Une légende ? (facultatif)')}
            placeholderTextColor={colors.muted}
            maxLength={140}
            style={st.input}
            accessibilityLabel={tr('Légende')}
          />

          <Text style={st.hint}>
            {xp ? tr('+{0} XP en publiant. Visible 24 h, par tes amis seulement.', xp) : tr('Plafond d’XP des stories atteint aujourd’hui. Visible 24 h, par tes amis seulement.')}
          </Text>
          {error ? <Text style={[st.hint, { color: colors.danger }]}>{error}</Text> : null}

          <Pressable accessibilityRole="button" disabled={!photo || busy || !api} onPress={() => void post()} style={[st.primary, (!photo || !api) && { opacity: 0.4 }]}>
            {busy ? <ActivityIndicator color={colors.onBrand} /> : <Text style={st.primaryText}>{quest ? tr('Partager ma quête') : tr('Publier ma story')}</Text>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.ink, textAlign: 'center' },
  preview: { width: '100%', aspectRatio: 9 / 14, borderRadius: 24, backgroundColor: colors.field },
  pickRow: { flexDirection: 'row', gap: 12 },
  pick: { flex: 1, aspectRatio: 3 / 4, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 12 },
  pickText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, textAlign: 'center' },
  label: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, maxWidth: '100%', borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.dark, borderColor: colors.accent },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  chipTextOn: { color: colors.onBrand },
  input: { minHeight: 52, borderRadius: 18, backgroundColor: colors.surface, paddingHorizontal: 16, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  primary: { minHeight: 54, borderRadius: 999, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onBrand },
});
