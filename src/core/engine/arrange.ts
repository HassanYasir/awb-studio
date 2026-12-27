import type { Envelope } from './envelope';
import { Bin } from './maxRects';

export type Item = { id: string; width: number; height: number; envelope: Envelope; canRotate: boolean; quantity?: number };
export type Paper = { width: number; height: number; margin: number; gap: number }; // same unit as items
export type Priority = 'save-paper' | 'largest';
export type Placed = { id: string; sheet: number; x: number; y: number; width: number; height: number; rotated: boolean; scale: number }; // x, y from top-left

type Piece = Item & { max: number };

const ORDERS: ((p: Piece) => number)[] = [
  (p) => p.width * p.height * p.envelope.minScale ** 2,
  (p) => Math.max(p.width, p.height) * p.envelope.minScale,
  (p) => p.height * p.envelope.minScale,
];

/** t = 0 puts every piece at its minimum, t = 1 at its maximum. */
function pack(pieces: Piece[], t: number, paper: Paper, order: (p: Piece) => number) {
  const { width, height, margin, gap } = paper;
  const bins: Bin[] = [];
  return [...pieces].sort((a, b) => order(b) - order(a)).map((p) => {
    const scale = p.envelope.minScale + t * (p.max - p.envelope.minScale);
    const w = p.width * scale, h = p.height * scale;
    let sheet = 0;
    for (;;) {
      bins[sheet] ??= new Bin(width - 2 * margin + gap, height - 2 * margin + gap);
      const r = bins[sheet].insert(w + gap, h + gap, p.canRotate);
      if (r) {
        const placed: Placed = { id: p.id, sheet, x: margin + r.x, y: margin + r.y, width: r.w - gap, height: r.h - gap, rotated: r.rotated, scale };
        return { piece: p, placed };
      }
      sheet++;
    }
  });
}

const sheetsOf = (layout: { placed: Placed }[]) => Math.max(-1, ...layout.map((l) => l.placed.sheet)) + 1;

function fewestSheets(pieces: Piece[], t: number, paper: Paper) {
  return ORDERS.map((o) => pack(pieces, t, paper, o)).sort((a, b) => sheetsOf(a) - sheetsOf(b))[0];
}

export function arrange(items: Item[], paper: Paper, priority: Priority = 'save-paper') {
  const innerW = paper.width - 2 * paper.margin;
  const innerH = paper.height - 2 * paper.margin;
  const unplaced: string[] = [];
  const pieces: Piece[] = [];

  for (const item of items) {
    const upright = Math.min(innerW / item.width, innerH / item.height);
    const turned = item.canRotate ? Math.min(innerW / item.height, innerH / item.width) : 0;
    const max = Math.min(item.envelope.maxScale, Math.max(upright, turned));
    if (max < item.envelope.minScale) unplaced.push(item.id);
    else for (let i = 0; i < (item.quantity ?? 1); i++) pieces.push({ ...item, max });
  }

  // 1. decide which pieces share a sheet
  const first = fewestSheets(pieces, priority === 'largest' ? 1 : 0, paper);
  const sheets = sheetsOf(first);
  const placements: Placed[] = [];

  // 2. grow each sheet's pieces as far as they still fit on it
  for (let sheet = 0; sheet < sheets; sheet++) {
    const group = first.filter((l) => l.placed.sheet === sheet);
    const members = group.map((l) => l.piece);
    let best = group.map((l) => l.placed);
    let low = 0, high = 1;
    for (let step = 0; step < 12; step++) {
      const t = step === 0 ? 1 : (low + high) / 2;
      const trial = fewestSheets(members, t, paper);
      if (sheetsOf(trial) === 1) {
        best = trial.map((l) => l.placed);
        low = t;
        if (t === 1) break;
      } else high = t;
    }
    placements.push(...best.map((p) => ({ ...p, sheet })));
  }
  return { placements, sheets, unplaced };
}
