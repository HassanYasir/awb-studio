import { Pressable, StyleSheet, Text } from 'react-native';

export function Button({ title, onPress, off }: { title: string; onPress: () => void; off?: boolean }) {
  return (
    <Pressable style={[s.button, off && s.off]} onPress={onPress} disabled={off}>
      <Text style={s.text}>{title}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: { backgroundColor: '#1d4ed8', padding: 14, borderRadius: 10, alignItems: 'center' },
  off: { opacity: 0.4 },
  text: { color: '#fff', fontWeight: '600' },
});
