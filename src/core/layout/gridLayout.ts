import { A4, LayoutEngine, PerSheet, Placement, Turn } from './types';

/** Fit a w×h page into one grid cell. Origin is bottom-left (PDF). */
export function place(w: number, h: number, pageRotate: number, index: number, perSheet: PerSheet): Placement {
  const cols = perSheet === 4 ? 2 : 1;
  const rows = perSheet === 1 ? 1 : 2;
  const margin = 14, gap = 8;
  const cellW = (A4.width - 2 * margin - (cols - 1) * gap) / cols;
  const cellH = (A4.height - 2 * margin - (rows - 1) * gap) / rows;
  const slot = index % perSheet;
  const cellX = margin + (slot % cols) * (cellW + gap);
  const cellY = A4.height - margin - cellH - Math.floor(slot / cols) * (cellH + gap);

  // /Rotate is clockwise; try an extra quarter turn and keep the bigger result
  const base = (360 - (pageRotate % 360)) % 360;
  const fits = [base, (base + 90) % 360].map((turn) => {
    const side = turn % 180 !== 0;
    const scale = Math.min(cellW / (side ? h : w), cellH / (side ? w : h), 1); // never enlarge
    return { turn: turn as Turn, scale };
  });
  const { turn, scale } = fits[1].scale > fits[0].scale + 0.001 ? fits[1] : fits[0];

  const dw = w * scale, dh = h * scale;
  const side = turn % 180 !== 0;
  const left = cellX + (cellW - (side ? dh : dw)) / 2;
  const bottom = cellY + (cellH - (side ? dw : dh)) / 2;
  // pdf-lib rotates around (x, y), so shift the anchor to keep the page in its box
  const x = left + (turn === 90 ? dh : turn === 180 ? dw : 0);
  const y = bottom + (turn === 180 ? dh : turn === 270 ? dw : 0);

  return { x, y, width: dw, height: dh, turn };
}

export const gridLayout: LayoutEngine = {
  arrange: (pages, perSheet) =>
    pages.map((p, i) => ({ ...place(p.width, p.height, p.rotation, i, perSheet), sheet: Math.floor(i / perSheet) })),
};
