import { PDFDocument, degrees } from 'pdf-lib';
import { A4 } from '../../core/layout/types';
import type { PdfComposer, PdfInspector } from '../../core/pdf/interfaces';

export const pdfLibInspector: PdfInspector = {
  async inspect(bytes) {
    const doc = await PDFDocument.load(bytes); // throws on encrypted files
    return doc.getPages().map((page) => {
      const { width, height } = page.getCropBox();
      return { width, height, rotation: page.getRotation().angle };
    });
  },
};

export const pdfLibComposer: PdfComposer = {
  async compose(files, placements) {
    if (!files.length) throw new Error('No files to arrange');
    const out = await PDFDocument.create();
    let index = 0;
    for (const bytes of files) {
      const source = await PDFDocument.load(bytes);
      for (const page of source.getPages()) {
        const p = placements[index++];
        while (out.getPageCount() <= p.sheet) out.addPage([A4.width, A4.height]);
        const box = page.getCropBox();
        const embedded = await out.embedPage(page, {
          left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height,
        });
        out.getPage(p.sheet).drawPage(embedded, {
          x: p.x, y: p.y, width: p.width, height: p.height, rotate: degrees(p.turn),
        });
      }
    }
    return out.save();
  },
};
