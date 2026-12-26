import { pdfLibComposer, pdfLibInspector } from '../../adapters/pdf/pdfLibAdapter';
import { fileSystemStorage } from '../../adapters/storage/fileSystemStorage';
import { gridLayout } from '../../core/layout/gridLayout';
import type { ImportedPdf, PerSheet } from '../../types';

export async function arrangeAndExport(docs: ImportedPdf[], perSheet: PerSheet) {
  const files = await Promise.all(docs.map((d) => fileSystemStorage.readBytes(d.uri)));
  const pages = (await Promise.all(files.map((f) => pdfLibInspector.inspect(f)))).flat();
  const bytes = await pdfLibComposer.compose(files, gridLayout.arrange(pages, perSheet));
  return fileSystemStorage.savePdf('exports', `AWB-${Date.now()}.pdf`, bytes);
}
