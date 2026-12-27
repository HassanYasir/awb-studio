import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Profile } from '../core/engine/envelope';

export function ProfilePicker({ value = 'medium', onChange }: { value?: Profile; onChange: (p: Profile) => void }) {
  return (
    <View style={s.row}>
      {(['simple', 'medium', 'complex'] as const).map((p) => (
        <Pressable key={p} style={[s.chip, value === p && s.on]} onPress={() => onChange(p)}>
          <Text style={s.text}>{p}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  chip: { flex: 1, padding: 8, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, alignItems: 'center' },
  on: { borderColor: '#1d4ed8', backgroundColor: '#dbeafe' },
  text: { color: '#111' },
});