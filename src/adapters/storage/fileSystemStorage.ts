import { Directory, File, Paths } from 'expo-file-system';

export const fileSystemStorage = {
  readBytes: (uri: string) => new File(uri).bytes(),
  savePdf(folder: 'awbs' | 'exports', name: string, bytes: Uint8Array) {
    const dir = new Directory(Paths.document, folder);
    dir.create({ intermediates: true, idempotent: true });
    const file = new File(dir, name);
    file.create({ overwrite: true });
    file.write(bytes);
    return file.uri;
  },
};
