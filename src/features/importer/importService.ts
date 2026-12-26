import * as DocumentPicker from 'expo-document-picker';
import { pdfLibInspector } from '../../adapters/pdf/pdfLibAdapter';
import { fileSystemStorage } from '../../adapters/storage/fileSystemStorage';
import type { ImportedPdf } from '../../types';

const toMm = (pt: number) => Math.round((pt * 25.4) / 72);

export async function importAwbPdfs() {
  const docs: ImportedPdf[] = [];
  const failed: string[] = [];
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf', multiple: true, copyToCacheDirectory: true,
  });
  if (result.canceled) return { docs, failed };

  for (const [i, asset] of result.assets.entries()) {
    try {
      const bytes = await fileSystemStorage.readBytes(asset.uri);
      const pages = await pdfLibInspector.inspect(bytes); // before saving: no orphan files
      const uri = fileSystemStorage.savePdf('awbs', `${Date.now()}-${i}.pdf`, bytes);
      const sizes = pages.map((p) => {
        const side = p.rotation % 180 !== 0;
        return `${toMm(side ? p.height : p.width)} × ${toMm(side ? p.width : p.height)} mm`;
      });
      docs.push({ id: uri, name: asset.name, uri, pageCount: pages.length, sizes });
    } catch {
      failed.push(asset.name);
    }
  }
  return { docs, failed };
}
