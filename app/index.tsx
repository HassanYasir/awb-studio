import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PerSheet } from '../src/core/layout/grid';
import { compose } from '../src/core/pdf/pdf';
import { Doc, importPdfs, readBytes, saveExport } from '../src/features/importer/files';

function Button({ title, onPress, off }: { title: string; onPress: () => void; off?: boolean }) {
  return (
    <Pressable style={[s.button, off && s.off]} onPress={onPress} disabled={off}>
      <Text style={s.buttonText}>{title}</Text>
    </Pressable>
  );
}

export default function Home() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [perSheet, setPerSheet] = useState<PerSheet>(1);
  const [output, setOutput] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      Alert.alert('Something went wrong', String(e));
    } finally {
      setBusy(false);
    }
  }

  const add = () =>
    run(async () => {
      const { docs: added, failed } = await importPdfs();
      setDocs((old) => [...old, ...added]);
      setOutput(undefined);
      if (failed.length) Alert.alert('Could not read', failed.join('\n'));
    });

  const build = () =>
    run(async () => {
      const files = await Promise.all(docs.map((d) => readBytes(d.uri)));
      setOutput(saveExport(await compose(files, perSheet)));
    });

  return (
    <SafeAreaView style={s.screen}>
      <Text style={s.title}>AWB Studio</Text>
      <Button title="Import AWB PDFs" onPress={add} off={busy} />

      <FlatList
        data={docs}
        keyExtractor={(d) => d.uri}
        ListEmptyComponent={<Text style={s.muted}>No PDFs imported yet.</Text>}
        renderItem={({ item }) => (
          <View style={s.card}>
            <Text style={s.name}>{item.name}</Text>
            <Text style={s.muted}>
              {item.pageCount} page(s) · {item.sizes.join(', ')}
            </Text>
          </View>
        )}
      />

      <View style={s.row}>
        {([1, 2, 4] as const).map((n) => (
          <Pressable key={n} style={[s.chip, perSheet === n && s.chipOn]} disabled={busy}
            onPress={() => { setPerSheet(n); setOutput(undefined); }}>
            <Text style={s.name}>{n} per A4</Text>
          </Pressable>
        ))}
      </View>
      <Button title={busy ? 'Working…' : 'Create A4 PDF'} onPress={build} off={busy || !docs.length} />

      {output && (
        <>
          <Button title="Print" onPress={() => run(() => Print.printAsync({ uri: output }))} />
          <Button title="Share / Save" onPress={() => run(() => Sharing.shareAsync(output, { mimeType: 'application/pdf' }))} />
        </>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: '700', color: '#111' },
  button: { backgroundColor: '#1d4ed8', padding: 14, borderRadius: 10, alignItems: 'center' },
  off: { opacity: 0.4 },
  buttonText: { color: '#fff', fontWeight: '600' },
  card: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, marginBottom: 8 },
  name: { color: '#111', fontWeight: '600' },
  muted: { color: '#666' },
  row: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, alignItems: 'center' },
  chipOn: { borderColor: '#1d4ed8', backgroundColor: '#dbeafe' },
});
