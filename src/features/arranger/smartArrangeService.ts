import { pdfLibComposer, pdfLibInspector } from '../../adapters/pdf/pdfLibAdapter';
import { fileSystemStorage } from '../../adapters/storage/fileSystemStorage';
import { arrange, Item } from '../../core/engine/arrange';
import { envelopeFor, Profile } from '../../core/engine/envelope';
import { A4, PageSize, SheetPlacement, Turn } from '../../core/layout/types';
import type { ImportedPdf } from '../../types';

const PT = 72 / 25.4; // points per mm
const PAPER = { width: 210, height: 297, margin: 5, gap: 4 }; // mm

export async function smartArrangeAndExport(docs: ImportedPdf[], profiles: Record<string, Profile>) {
  const files: Uint8Array[] = [];
  const pages: PageSize[] = [];
  const items: Item[] = [];

  for (const doc of docs) {
    const bytes = await fileSystemStorage.readBytes(doc.uri);
    files.push(bytes);
    for (const page of await pdfLibInspector.inspect(bytes)) {
      const side = page.rotation % 180 !== 0;
      items.push({
        id: String(pages.length), // page order, which the composer relies on
        width: (side ? page.height : page.width) / PT,
        height: (side ? page.width : page.height) / PT,
        envelope: envelopeFor(profiles[doc.id] ?? 'medium'),
        canRotate: true,
      });
      pages.push(page);
    }
  }

  const result = arrange(items, PAPER);
  if (result.unplaced.length) throw new Error('A page is too large for A4 at its minimum size');

  // engine: mm from top-left. PDF: points from bottom-left, rotated around the anchor.
  const placements: SheetPlacement[] = [...result.placements]
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((p) => {
      const page = pages[Number(p.id)];
      const turn = ((360 - page.rotation + (p.rotated ? 90 : 0)) % 360) as Turn;
      const width = page.width * p.scale;
      const height = page.height * p.scale;
      const left = p.x * PT;
      const bottom = A4.height - (p.y + p.height) * PT;
      return {
        sheet: p.sheet, turn, width, height,
        x: left + (turn === 90 ? height : turn === 180 ? width : 0),
        y: bottom + (turn === 180 ? height : turn === 270 ? width : 0),
      };
    });

  const output = await pdfLibComposer.compose(files, placements);
  return fileSystemStorage.savePdf('exports', `AWB-${Date.now()}.pdf`, output);
}
