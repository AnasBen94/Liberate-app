import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { HALO, PORTRAIT_IMAGE } from '@/components/portraits';
import { tap } from '@/lib/device';
import { colorAt } from '@/lib/identity';
import { PORTRAIT_IDS, type PortraitId } from '@/lib/portraits';
import { colors } from '@/theme';

/** Les avatars 3D prêts à choisir : en grille (Photo et style) ou sur une ligne (première ouverture). */
export function PortraitPicker({ value, onPick, color = 0, row = false }: { value: PortraitId | null; onPick: (id: PortraitId) => void; color?: number; row?: boolean }) {
  const items = PORTRAIT_IDS.map((id, i) => {
    const on = id === value;
    return (
      <Pressable
        key={id}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        accessibilityLabel={`Avatar 3D ${i + 1}`}
        onPress={() => {
          tap();
          onPick(id);
        }}
        style={[st.item, row ? st.itemRow : st.itemGrid, on && st.on]}
      >
        <View style={[st.disc, { backgroundColor: colorAt(color) }]}>
          <Image source={HALO} style={StyleSheet.absoluteFill} contentFit="fill" />
          <Image source={PORTRAIT_IMAGE[id]} style={StyleSheet.absoluteFill} contentFit="cover" recyclingKey={id} />
        </View>
      </Pressable>
    );
  });
  if (row) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" style={{ marginHorizontal: -24 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 4 }}>
        {items}
      </ScrollView>
    );
  }
  return (
    <View style={st.grid} accessibilityRole="radiogroup">
      {items}
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  item: { padding: 3, borderRadius: 999, borderWidth: 3, borderColor: 'transparent' },
  itemGrid: { width: '25%', aspectRatio: 1 },
  itemRow: { width: 92, height: 92 },
  on: { borderColor: colors.accent },
  disc: { flex: 1, borderRadius: 999, overflow: 'hidden' },
});
