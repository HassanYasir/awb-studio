import { PDFDocument, degrees } from 'pdf-lib';
import { pageMarks } from '../../adapters/pdf/pdfContent';
import { fileSystemStorage } from '../../adapters/storage/fileSystemStorage';
import { Block, findBlocks } from '../../core/analysis/blocks';
import { arrange } from '../../core/engine/arrange';
import { tweak } from '../../core/engine/envelope';
import { A4, Turn } from '../../core/layout/types';
import type { ImportedPdf } from '../../types';

export type Found = Block & { page: number };
const PT = 72 / 25.4;

export async function analyze(uri: string): Promise<Found[]> {
  const doc = await PDFDocument.load(await fileSystemStorage.readBytes(uri));
  return doc.getPages().flatMap((page, index) => {
    const blocks = findBlocks(pageMarks(page));
    const crop = page.getCropBox();
    // nothing readable: keep the whole page
    const whole = { x: crop.x, y: crop.y, width: crop.width, height: crop.height, envelope: { minScale: 0.95, maxScale: 1 } };
    return (blocks.length ? blocks : [whole]).map((b) => ({ ...b, page: index }));
  });
}

/** minimums: the user's chosen minimum scale per document id */
export async function buildSheets(docs: ImportedPdf[], found: Record<string, Found[]>, minimums: Record<string, number>) {
  const out = await PDFDocument.create();
  const all: { source: PDFDocument; block: Found; doc: string }[] = [];
  for (const d of docs) {
    const source = await PDFDocument.load(await fileSystemStorage.readBytes(d.uri));
    for (const block of found[d.id] ?? []) all.push({ source, block, doc: d.id });
  }

  const sideways = (i: number) => all[i].source.getPage(all[i].block.page).getRotation().angle % 180 !== 0;
  const { placements, sheets, unplaced } = arrange(
    all.map(({ block, doc }, i) => ({
      id: String(i),
      width: (sideways(i) ? block.height : block.width) / PT,
      height: (sideways(i) ? block.width : block.height) / PT,
      envelope: tweak(block.envelope, minimums[doc]),
      canRotate: true,
    })),
    { width: 210, height: 297, margin: 5, gap: 4 },
  );
  if (unplaced.length) throw new Error(`${unplaced.length} item(s) are too large for A4`);
  for (let i = 0; i < sheets; i++) out.addPage([A4.width, A4.height]);

  for (const p of placements) {
    const { source, block } = all[Number(p.id)];
    const page = source.getPage(block.page);
    const embedded = await out.embedPage(page, {
      left: block.x, bottom: block.y, right: block.x + block.width, top: block.y + block.height,
    });
    const turn = ((360 - page.getRotation().angle + (p.rotated ? 90 : 0)) % 360) as Turn;
    const width = block.width * p.scale, height = block.height * p.scale;
    out.getPage(p.sheet).drawPage(embedded, {
      width, height, rotate: degrees(turn),
      x: p.x * PT + (turn === 90 ? height : turn === 180 ? width : 0),
      y: A4.height - (p.y + p.height) * PT + (turn === 180 ? height : turn === 270 ? width : 0),
    });
  }
  const uri = fileSystemStorage.savePdf('exports', `AWB-${Date.now()}.pdf`, await out.save());
  return { uri, items: placements.length, sheets };
}
