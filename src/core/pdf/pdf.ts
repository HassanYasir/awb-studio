import { PDFDocument, degrees } from 'pdf-lib';
import { A4, PerSheet, place } from '../layout/grid';

const toMm = (pt: number) => Math.round((pt * 25.4) / 72);

export async function inspect(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes); // throws on encrypted files
  const sizes = doc.getPages().map((page) => {
    const { width, height } = page.getCropBox();
    const side = page.getRotation().angle % 180 !== 0;
    return `${toMm(side ? height : width)} × ${toMm(side ? width : height)} mm`;
  });
  return { pageCount: sizes.length, sizes };
}

export async function compose(files: Uint8Array[], perSheet: PerSheet) {
  const out = await PDFDocument.create();
  if (files.length === 0) return out.save(); // or throw
  let sheet = out.addPage([A4.width, A4.height]);
  let index = 0;

  for (const bytes of files) {
    const source = await PDFDocument.load(bytes);
    for (const page of source.getPages()) {
      if (index > 0 && index % perSheet === 0) sheet = out.addPage([A4.width, A4.height]);
      const box = page.getCropBox();
      const embedded = await out.embedPage(page, {
        left: box.x,
        bottom: box.y,
        right: box.x + box.width,
        top: box.y + box.height,
      });
      const p = place(box.width, box.height, page.getRotation().angle, index, perSheet);
      sheet.drawPage(embedded, { x: p.x, y: p.y, width: p.width, height: p.height, rotate: degrees(p.turn) });
      index++;
    }
  }
  return out.save();
}
