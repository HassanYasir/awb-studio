import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { v4 as uuid } from "uuid";
import type { ImportedPdf } from "../../types/pdf";

export async function importAwbPdfs(): Promise<ImportedPdf[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    multiple: true,
    copyToCacheDirectory: true, // required so we can read it immediately
  });

  if (result.canceled || !result.assets) return [];

  const imported: ImportedPdf[] = [];

  for (const asset of result.assets) {
    const id = uuid();
    const dest = new File(Paths.document, `awb_${id}.pdf`);
    const source = new File(asset.uri);

    await source.copy(dest); // move out of cache into app-managed storage

    imported.push({
      id,
      name: asset.name,
      uri: dest.uri,
      size: asset.size ?? 0,
    });
  }

  return imported;
}