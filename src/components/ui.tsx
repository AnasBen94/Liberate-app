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

import { tap } from '@/lib/device';
import { colors, fonts, radius, space } from '@/theme';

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
}: { v?: Variant; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; accessibilityRole?: 'header' }) {
  return (
    <Text style={[{ color: colors.ink }, variantStyle[v], style]} {...rest}>
      {children}
    </Text>
  );
}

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
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled || loading}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        isLink ? s.link : s.btn,
        kind === 'primary' && { backgroundColor: colors.brand },
        kind === 'secondary' && { backgroundColor: colors.brandSoft },
        kind === 'ink' && { backgroundColor: colors.ink },
        (disabled || loading) && !isLink && { opacity: 0.4 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={kind === 'secondary' ? colors.brand : colors.white} />
      ) : (
        <Text
          style={[
            s.btnText,
            kind === 'secondary' && { color: colors.brand },
            isLink && { color: colors.muted, textDecorationLine: 'underline', fontFamily: fonts.medium, fontSize: 15 },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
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
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        s.choice,
        selected && { borderColor: color, backgroundColor: color + '1F' },
        pressed && { opacity: 0.85 },
      ]}
    >
      <Text style={s.choiceText}>{label}</Text>
      {hint ? <Text style={s.choiceHint}>{hint}</Text> : null}
    </Pressable>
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

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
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
      <View style={[s.box, checked && { backgroundColor: colors.brand, borderColor: colors.brand }]}>
        {checked ? <Text style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 14, lineHeight: 16 }}>✓</Text> : null}
      </View>
      <Text style={[s.body15, { flex: 1 }]}>{children}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 54, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  btnText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 17 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: space.md },
  choice: {
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: 15,
    paddingVertical: 11,
    minHeight: 48,
    justifyContent: 'center',
  },
  choiceText: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  choiceHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  fieldLabel: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink, marginBottom: 6 },
  input: {
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontFamily: fonts.regular,
    fontSize: 17,
    color: colors.ink,
    backgroundColor: colors.bg,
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
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundText: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 26, color: colors.ink },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: space.lg },
  track: { backgroundColor: 'rgba(17,17,20,0.08)', borderRadius: radius.pill, overflow: 'hidden' },
  check: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: space.lg },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#C9C9D3',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  body15: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
});
