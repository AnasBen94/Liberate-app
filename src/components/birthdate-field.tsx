import { useRef } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';

import { colors, fonts } from '@/theme';

export interface BirthParts {
  day: string;
  month: string;
  year: string;
}

/**
 * Date de naissance en trois champs numériques (jour, mois, année) : on passe au champ
 * suivant dès qu'il est rempli. `order` « ymd » pour les langues qui écrivent l'année d'abord.
 */
export function BirthdateField({
  value,
  onChange,
  labels,
  order = 'dmy',
  error,
  autoFocus,
}: {
  value: BirthParts;
  onChange: (v: BirthParts) => void;
  labels: { day: string; month: string; year: string };
  order?: 'dmy' | 'ymd';
  error?: string | null;
  autoFocus?: boolean;
}) {
  const refs = { day: useRef<TextInputInstance>(null), month: useRef<TextInputInstance>(null), year: useRef<TextInputInstance>(null) };
  const keys: (keyof BirthParts)[] = order === 'ymd' ? ['year', 'month', 'day'] : ['day', 'month', 'year'];
  const max = { day: 2, month: 2, year: 4 } as const;

  const set = (k: keyof BirthParts, raw: string) => {
    const v = raw.replace(/\D/g, '').slice(0, max[k]);
    onChange({ ...value, [k]: v });
    const i = keys.indexOf(k);
    if (v.length === max[k] && i < keys.length - 1) refs[keys[i + 1]].current?.focus();
  };

  return (
    <View>
      <View style={st.row}>
        {keys.map((k, i) => (
          <View key={k} style={{ flex: k === 'year' ? 1.5 : 1 }}>
            <Text style={st.label} nativeID={`birth-${k}`}>{labels[k]}</Text>
            <TextInput
              ref={refs[k]}
              value={value[k]}
              onChangeText={(v) => set(k, v)}
              onKeyPress={(e) => {
                if (e.nativeEvent.key === 'Backspace' && !value[k] && i > 0) refs[keys[i - 1]].current?.focus();
              }}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={max[k]}
              autoFocus={autoFocus && i === 0}
              accessibilityLabel={labels[k]}
              accessibilityLabelledBy={`birth-${k}`}
              style={[st.input, error ? { borderColor: colors.danger } : null]}
            />
          </View>
        ))}
      </View>
      {error ? (
        <Text style={st.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, marginBottom: 6 },
  input: {
    minHeight: 60,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.field,
    backgroundColor: colors.field,
    paddingHorizontal: 12,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 22,
    color: colors.ink,
  },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger, marginTop: 10 },
});
