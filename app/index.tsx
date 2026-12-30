import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { analyze, buildSheets, Found } from '../src/features/arranger/autoService';
import { printPdf, sharePdf } from '../src/features/exporter/exportService';
import { importAwbPdfs } from '../src/features/importer/importService';
import type { ImportedPdf } from '../src/types';

export default function Home() {
  const [docs, setDocs] = useState<ImportedPdf[]>([]);
  const [found, setFound] = useState<Record<string, Found[]>>({});
  const [minimums, setMinimums] = useState<Record<string, number>>({});
  const [output, setOutput] = useState<{ uri: string; items: number; sheets: number }>();
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    try { await task(); } catch (e) { Alert.alert('Something went wrong', String(e)); }
    setBusy(false);
  }

  const add = () => run(async () => {
    const { docs: added, failed } = await importAwbPdfs();
    for (const d of added) {
      const blocks = await analyze(d.uri);
      setFound((old) => ({ ...old, [d.id]: blocks }));
      setDocs((old) => [...old, d]);
    }
    setOutput(undefined);
    if (failed.length) Alert.alert('Could not read', failed.join('\n'));
  });

  const step = (id: string, value: number) => {
    setMinimums((old) => ({ ...old, [id]: value }));
    setOutput(undefined);
  };

  return (
    <SafeAreaView style={s.screen}>
      <Text style={s.title}>AWB Studio</Text>
      <Button title="Import PDFs" onPress={add} off={busy} />
      <FlatList
        data={docs}
        keyExtractor={(d) => d.id}
        renderItem={({ item }) => {
          const blocks = found[item.id] ?? [];
          const auto = Math.min(...blocks.map((b) => b.envelope.minScale));
          const value = minimums[item.id] ?? auto;
          return (
            <View style={s.card}>
              <Text style={s.name}>{item.name}</Text>
              <Text style={s.text}>{blocks.length} item(s) found. Smallest size: {Math.round(value * 100)}%</Text>
              <View style={s.row}>
                {[-0.05, 0.05].map((d) => (
                  <Pressable key={d} style={s.chip} disabled={busy}
                    onPress={() => step(item.id, Math.min(1, Math.max(auto, value + d)))}>
                    <Text style={s.text}>{d < 0 ? 'Smaller' : 'Larger'}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        }}
      />
      <Button title={busy ? 'Working…' : 'Create A4 PDF'} off={busy || !docs.length}
        onPress={() => run(async () => setOutput(await buildSheets(docs, found, minimums)))} />
      {output && (
        <>
          <Text style={s.text}>{output.items} item(s) on {output.sheets} sheet(s)</Text>
          <Button title="Print" onPress={() => run(() => printPdf(output.uri))} />
          <Button title="Share / Save" onPress={() => run(() => sharePdf(output.uri))} />
        </>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: '700', color: '#111' },
  card: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, marginBottom: 8 },
  name: { color: '#111', fontWeight: '600' },
  text: { color: '#444' },
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  chip: { flex: 1, padding: 8, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, alignItems: 'center' },
});