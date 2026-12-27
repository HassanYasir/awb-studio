import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
// import { arrangeAndExport } from '../src/features/arranger/arrangeService';
import { ProfilePicker } from '../src/components/ProfilePicker';
import type { Profile } from '../src/core/engine/envelope';
import { smartArrangeAndExport } from '../src/features/arranger/smartArrangeService';
import { printPdf, sharePdf } from '../src/features/exporter/exportService';
import { importAwbPdfs } from '../src/features/importer/importService';
import type { ImportedPdf } from '../src/types';

export default function Home() {
  const [docs, setDocs] = useState<ImportedPdf[]>([]);
  // const [perSheet, setPerSheet] = useState<PerSheet>(1);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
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
      const { docs: added, failed } = await importAwbPdfs();
      setDocs((old) => [...old, ...added]);
      setOutput(undefined);
      if (failed.length) Alert.alert('Could not read', failed.join('\n'));
    });

  const build = () =>
    run(async () => {
      setOutput(await smartArrangeAndExport(docs, profiles));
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
            <ProfilePicker
  value={profiles[item.id]}
  onChange={(p) => {
    setProfiles((old) => ({ ...old, [item.id]: p }));
    setOutput(undefined);
  }}
/>
            <Text style={s.name}>{item.name}</Text>
            <Text style={s.muted}>
              {item.pageCount} page(s) · {item.sizes.join(', ')}
            </Text>
          </View>
        )}
      />

      {/* <View style={s.row}>
        {([1, 2, 4] as const).map((n) => (
          <Pressable key={n} style={[s.chip, perSheet === n && s.chipOn]} disabled={busy}
            onPress={() => { setPerSheet(n); setOutput(undefined); }}>
            <Text style={s.name}>{n} per A4</Text>
          </Pressable>
        ))}
      </View> */}
      <Button title={busy ? 'Working…' : 'Create A4 PDF'} onPress={build} off={busy || !docs.length} />

      {output && (
        <>
          <Button title="Print" onPress={() => run(() => printPdf(output))} />
          <Button title="Share / Save" onPress={() => run(() => sharePdf(output))} />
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
  muted: { color: '#666' },
  row: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, alignItems: 'center' },
  chipOn: { borderColor: '#1d4ed8', backgroundColor: '#dbeafe' },
});
