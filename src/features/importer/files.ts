import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { inspect } from '../../core/pdf/pdf';

export type Doc = { uri: string; name: string; pageCount: number; sizes: string[] };

function folder(name: string) {
  const dir = new Directory(Paths.document, name);
  dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export async function importPdfs() {
  const docs: Doc[] = [];
  const failed: string[] = [];
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return { docs, failed };

  for (const [i, asset] of result.assets.entries()) {
try {
  const copy = new File(folder('awbs'), `${Date.now()}-${i}.pdf`);
  await new File(asset.uri).copy(copy);
  const info = await inspect(await copy.bytes());
  docs.push({ uri: copy.uri, name: asset.name, ...info });
} catch {
  failed.push(asset.name);
  // cleanup: try { copy.delete() } catch {}
}
  }
  return { docs, failed };
}

export const readBytes = (uri: string) => new File(uri).bytes();

export function saveExport(bytes: Uint8Array) {
  const file = new File(folder('exports'), `AWB-${Date.now()}.pdf`);
  // file.create();
  file.write(bytes);
  return file.uri;
}
