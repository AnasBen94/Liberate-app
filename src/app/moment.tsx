import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { takePhoto } from '@/features/social/media';
import { success, tap, warn } from '@/lib/device';
import { localDay } from '@/lib/progression';
import { useSocial } from '@/lib/social';
import { colors, fonts, space } from '@/theme';
import { tr } from '@/i18n/tr';

/**
 * Moment du jour, façon BeReal : d'abord ce que tu as devant toi, puis ton selfie, à l'appareil photo
 * (pas de galerie). Une seule publication par jour, visible par tes amis qui ont posté la leur.
 */
export default function MomentCapture() {
  const api = useSocial();
  const [back, setBack] = useState<string | null>(null);
  const [front, setFront] = useState<string | null>(null);
  const [swap, setSwap] = useState(false);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shoot = async (which: 'back' | 'front') => {
    tap();
    setError(null);
    const uri = await takePhoto(which);
    if (!uri) {
      setError(tr('Pas de photo. Si l’appareil photo est bloqué, autorise-le dans les réglages du téléphone.'));
      return;
    }
    if (which === 'back') setBack(uri);
    else setFront(uri);
  };

  const post = async () => {
    if (!api || !back || !front) return;
    setBusy(true);
    try {
      await api.postMoment(localDay(), back, front, caption.slice(0, 140));
      success();
      router.back();
    } catch (e) {
      warn();
      setError(String(e).includes('duplicate') ? tr('Tu as déjà posté ton moment aujourd’hui.') : tr('Publication impossible. Vérifie ta connexion.'));
    }
    setBusy(false);
  };

  const step = !back ? 1 : !front ? 2 : 3;
  const big = swap ? front : back;
  const small = swap ? back : front;

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/amis'))} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="close" size={22} />
        </Pressable>
        <Text accessibilityRole="header" style={st.title}>{tr('Ton moment du jour')}</Text>
        <Text style={st.step} accessibilityLabel={tr('Étape {0} sur 3', step)}>{step}/3</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
          {step < 3 ? (
            <>
              <View style={st.frame}>
                {back ? <Image source={{ uri: back }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={tr('Ta première photo')} /> : null}
                <View style={st.frameInner}>
                  <View style={st.bigIcon}>
                    <Glyph name="camera" size={36} color={colors.white} />
                  </View>
                  <Text style={st.frameTitle}>{step === 1 ? tr('Ce que tu fais, là maintenant') : tr('Maintenant, ton selfie')}</Text>
                  <Text style={st.frameText}>
                    {step === 1 ? tr('Ta séance, ton repas, ta vue, ton bureau. Pas besoin que ce soit beau.') : tr('Pour que tes amis voient ta tête du moment.')}
                  </Text>
                </View>
              </View>
              <Pressable accessibilityRole="button" onPress={() => void shoot(step === 1 ? 'back' : 'front')} style={st.primary}>
                <Glyph name="camera" size={20} color={colors.white} />
                <Text style={st.primaryText}>{step === 1 ? tr('Prendre la photo') : tr('Prendre mon selfie')}</Text>
              </Pressable>
              {step === 2 ? (
                <Pressable accessibilityRole="button" onPress={() => setBack(null)} style={st.ghost}>
                  <Text style={st.ghostText}>{tr('Reprendre la première photo')}</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <>
              <View style={st.frame}>
                <Image source={{ uri: big! }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={swap ? tr('Ton selfie') : tr('Ta photo')} />
                <Pressable accessibilityRole="button" accessibilityLabel={tr('Inverser les deux photos')} onPress={() => (tap(), setSwap((v) => !v))} style={st.inset}>
                  <Image source={{ uri: small! }} style={StyleSheet.absoluteFill} contentFit="cover" />
                </Pressable>
              </View>
              <View style={st.row}>
                <Pressable accessibilityRole="button" onPress={() => (setBack(null), setFront(null), setSwap(false))} style={[st.ghost, { flex: 1 }]}>
                  <Glyph name="reset" size={18} color={colors.ink} />
                  <Text style={st.ghostText}>{tr('Recommencer')}</Text>
                </Pressable>
              </View>
              <TextInput
                value={caption}
                onChangeText={(v) => setCaption(v.slice(0, 140))}
                placeholder={tr('Une légende ? (facultatif)')}
                placeholderTextColor={colors.placeholder}
                maxLength={140}
                accessibilityLabel={tr('Légende')}
                style={st.input}
              />
              <Text style={st.count}>{caption.length}/140</Text>
              <Pressable accessibilityRole="button" onPress={post} disabled={busy || !api} style={[st.primary, busy && { opacity: 0.6 }]}>
                {busy ? <ActivityIndicator color={colors.white} /> : <Glyph name="send" size={20} color={colors.white} />}
                <Text style={st.primaryText}>{tr('Publier pour mes amis')}</Text>
              </Pressable>
            </>
          )}
          {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}
          <Text style={st.note}>{tr('Visible uniquement par tes amis qui ont aussi posté leur moment ce jour-là. Une publication par jour.')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.lg, paddingVertical: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
  step: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  body: { padding: space.lg, gap: 14 },
  frame: { width: '100%', aspectRatio: 3 / 4, borderRadius: 28, backgroundColor: colors.dark, overflow: 'hidden', alignSelf: 'center', maxWidth: 460 },
  frameInner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12, backgroundColor: 'rgba(30,31,34,0.55)' },
  bigIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  frameTitle: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 30, color: colors.white, textAlign: 'center' },
  frameText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  inset: { position: 'absolute', top: 14, left: 14, width: '30%', aspectRatio: 3 / 4, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: colors.white },
  row: { flexDirection: 'row', gap: 10 },
  primary: { minHeight: 56, borderRadius: 999, backgroundColor: colors.dark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  ghost: { minHeight: 48, borderRadius: 999, backgroundColor: colors.field, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ghostText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  input: { minHeight: 52, borderRadius: 18, backgroundColor: colors.surface, paddingHorizontal: 16, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  count: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: 'right', marginTop: -8 },
  error: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.danger },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center' },
});
