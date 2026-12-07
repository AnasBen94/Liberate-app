import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { Glass, glassShadow } from '@/components/glass';
import { PressableScale } from '@/components/motion';
import { tap } from '@/lib/device';
import { colors, fonts, radius, shadow, space } from '@/theme';

/* ---------- Texte ---------- */

type Variant = 'display' | 'title' | 'h2' | 'h3' | 'body' | 'label' | 'small' | 'caption';

const variantStyle: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.semibold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  title: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
  h2: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  h3: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.muted },
};

export function Txt({
  v = 'body',
  style,
  children,
  ...rest
}: { v?: Variant; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; accessibilityRole?: 'header'; accessibilityLabel?: string }) {
  return (
    <Text style={[{ color: colors.ink }, variantStyle[v], style]} {...rest}>
      {typeof children === 'string' ? frenchSpaces(children) : children}
    </Text>
  );
}

/** Typographie française : espace insécable avant ? ! : ; » et après «, pour ne jamais laisser un « ? » seul en début de ligne. */
export const frenchSpaces = (t: string) => t.replace(/ ([?!:;»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');

/* ---------- Boutons ---------- */

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ink' | 'link';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isLink = kind === 'link';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled || loading}
      onPress={onPress}
      scaleTo={isLink ? 1 : 0.97}
      style={[
        isLink ? s.link : s.btn,
        kind === 'primary' && { backgroundColor: colors.dark },
        kind === 'secondary' && { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line },
        kind === 'ink' && { backgroundColor: colors.brand },
        (disabled || loading) && !isLink && { opacity: 0.4 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={kind === 'secondary' ? colors.dark : colors.white} />
      ) : (
        <Text
          style={[
            s.btnText,
            kind === 'secondary' && { color: colors.dark },
            isLink && { color: colors.muted, textDecorationLine: 'underline', fontFamily: fonts.medium, fontSize: 15 },
          ]}
        >
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

/* ---------- Choix (puces) ---------- */

export function Choice({
  label,
  selected,
  onPress,
  color = colors.brand,
  hint,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
  hint?: string;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.choice, selected && { backgroundColor: colors.dark, borderColor: colors.dark }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {color !== colors.brand ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} /> : null}
        <Text style={[s.choiceText, selected && { color: colors.white }]}>{label}</Text>
      </View>
      {hint ? <Text style={[s.choiceHint, selected && { color: 'rgba(255,255,255,0.7)' }]}>{hint}</Text> : null}
    </PressableScale>
  );
}

export function ChoiceGroup({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.choices, style]}>{children}</View>;
}

/* ---------- Champ ---------- */

export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ marginTop: space.lg }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor="#A7A7B2"
        {...input}
        style={[s.input, error ? { borderColor: colors.danger } : null, input.style]}
      />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

/* ---------- Réglage − / + ---------- */

export function Stepper({
  label,
  hint,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  const set = (dir: number) => onChange(Math.min(max, Math.max(min, Math.round((value + dir * step) * 100) / 100)));
  return (
    <View style={s.stepRow}>
      <View style={{ flex: 1 }}>
        <Text style={s.stepLabel}>{label}</Text>
        {hint ? <Text style={s.choiceHint}>{hint}</Text> : null}
      </View>
      <View style={s.stepCtrl}>
        <RoundBtn label="−" a11y="Moins" disabled={value <= min} onPress={() => set(-1)} />
        <Text style={s.stepValue}>{display}</Text>
        <RoundBtn label="+" a11y="Plus" disabled={value >= max} onPress={() => set(1)} />
      </View>
    </View>
  );
}

function RoundBtn({ label, a11y, onPress, disabled }: { label: string; a11y: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [s.round, disabled && { opacity: 0.35 }, pressed && { backgroundColor: colors.card }]}
    >
      <Text style={s.roundText}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Divers ---------- */

/** Carte en verre liquide (le fond coloré passe à travers). `plain` : carte blanche pleine. */
export function Card({ children, style, plain }: { children: ReactNode; style?: StyleProp<ViewStyle>; plain?: boolean }) {
  if (plain) return <View style={[s.card, shadow, style]}>{children}</View>;
  return (
    <View style={[s.card, s.glassCard, glassShadow, style]}>
      <Glass radius={radius.xl} pointerEvents="none" style={s.glassBg} />
      {children}
    </View>
  );
}

export function ProgressBar({ value, color = colors.brand, height = 8 }: { value: number; color?: string; height?: number }) {
  return (
    <View style={[s.track, { height }]}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: '100%', backgroundColor: color, borderRadius: radius.pill }} />
    </View>
  );
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => {
        tap();
        onChange(!checked);
      }}
      style={s.check}
    >
      <View style={[s.box, checked && { backgroundColor: colors.dark, borderColor: colors.dark }]}>
        {checked ? <Text style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 14, lineHeight: 16 }}>✓</Text> : null}
      </View>
      <Text style={[s.body15, { flex: 1 }]}>{children}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  btnText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 17 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: space.md },
  choice: {
    borderWidth: 1.5,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 11,
    minHeight: 46,
    justifyContent: 'center',
  },
  choiceText: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  choiceHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  fieldLabel: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontFamily: fonts.regular,
    fontSize: 17,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger, marginTop: 6 },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  stepLabel: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  stepCtrl: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepValue: { minWidth: 88, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 0,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundText: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 26, color: colors.ink },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.lg },
  glassCard: { backgroundColor: 'transparent', zIndex: 0 },
  glassBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 },
  track: { backgroundColor: 'rgba(17,17,20,0.08)', borderRadius: radius.pill, overflow: 'hidden' },
  check: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: space.lg },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#C9C9D3',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  body15: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
});
