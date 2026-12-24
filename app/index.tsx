import { useState } from "react";
import {
  View,
  Text,
  Button,
  FlatList,
  StyleSheet,
  Alert,
} from "react-native";
import * as Sharing from "expo-sharing";
import { importAwbPdfs } from "../src/features/importer/importService";
import { inspectPdf } from "../src/adapters/pdf/pdfLibAdapter";
import { createA4TestPdf } from "../src/core/pdf/composer";
import type { ImportedPdf, PdfDocumentInfo } from "../src/types/pdf";

export default function HomeScreen() {
  const [files, setFiles] = useState<ImportedPdf[]>([]);
  const [infos, setInfos] = useState<Record<string, PdfDocumentInfo>>({});
  const [outputUri, setOutputUri] = useState<string | null>(null);

  async function handleImport() {
    try {
      const imported = await importAwbPdfs();
      if (imported.length === 0) return;

      setFiles((prev) => [...prev, ...imported]);

      const infoMap: Record<string, PdfDocumentInfo> = {};
      for (const f of imported) {
        infoMap[f.id] = await inspectPdf(f.uri);
      }
      setInfos((prev) => ({ ...prev, ...infoMap }));
    } catch (e) {
      Alert.alert("Import failed", String(e));
    }
  }

  async function handleCompose() {
    try {
      const uri = await createA4TestPdf(files.map((f) => f.uri));
      setOutputUri(uri);
    } catch (e) {
      Alert.alert("Compose failed", String(e));
    }
  }

  async function handleShare() {
    if (!outputUri) return;
    const available = await Sharing.isAvailableAsync();
    if (available) {
      await Sharing.shareAsync(outputUri);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AWB Studio</Text>
      <Text style={styles.subtitle}>Milestone 1 — PDF Foundation</Text>

      <Button title="Import AWB PDFs" onPress={handleImport} />

      <FlatList
        style={styles.list}
        data={files}
        keyExtractor={(f) => f.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>
              {infos[item.id]?.pageCount ?? "?"} pages ·{" "}
              {infos[item.id]?.pages[0]?.width.toFixed(0)} ×{" "}
              {infos[item.id]?.pages[0]?.height.toFixed(0)} pt
            </Text>
          </View>
        )}
      />

      {files.length > 0 && (
        <Button title="Create A4 Test PDF" onPress={handleCompose} />
      )}

      {outputUri && (
        <>
          <Text style={styles.meta}>Output saved: {outputUri}</Text>
          <Button title="Share / Open" onPress={handleShare} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 48 },
  title: { fontSize: 24, fontWeight: "bold" },
  subtitle: { fontSize: 14, color: "#666", marginBottom: 16 },
  list: { marginVertical: 16 },
  item: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#eee" },
  name: { fontWeight: "600" },
  meta: { fontSize: 12, color: "#666" },
});