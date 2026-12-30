import type { Envelope } from '../engine/envelope';

export type Mark = { x0: number; y0: number; x1: number; y1: number; textPt?: number; barPt?: number; image?: boolean };
export type Block = { x: number; y: number; width: number; height: number; envelope: Envelope };

type Group = { x0: number; y0: number; x1: number; y1: number; marks: Mark[] };
const near = (a: Mark | Group, b: Mark | Group, gap: number) =>
  a.x0 <= b.x1 + gap && b.x0 <= a.x1 + gap && a.y0 <= b.y1 + gap && b.y0 <= a.y1 + gap;
const join = (a: Group, b: Group): Group => ({
  x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1),
  marks: a.marks.concat(b.marks),
});

function cluster(groups: Group[], gap: number, allow: (a: Group, b: Group) => boolean) {
  const out = [...groups];
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      if (near(out[i], out[j], gap) && allow(out[i], out[j])) {
        out[i] = join(out[i], out[j]);
        out.splice(j, 1);
        j = i; // the box grew: check again
      }
    }
  }
  return out;
}

const low = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 10)];
const hasCode = (g: Group) => g.marks.filter((m) => m.barPt).length >= 15 || g.marks.some((m) => m.image);

function envelopeOf(marks: Mark[]): Envelope {
  const bars = marks.flatMap((m) => (m.barPt ? [m.barPt] : []));
  const text = marks.flatMap((m) => (m.textPt ? [m.textPt] : []));
  const limits: number[] = [];
  if (bars.length >= 15) limits.push(0.25 / ((low(bars) * 25.4) / 72)); // 0.25 mm narrowest bar
  if (text.length) limits.push(4 / low(text)); // 4 pt smallest print
  const measured = limits.length ? Math.max(...limits) : 0.7;
  return { minScale: Math.min(1, Math.max(0.5, measured)), maxScale: 1 };
}

/** Separate printed areas on one page, each with its own safe scale range. */
export function findBlocks(marks: Mark[]): Block[] {
  const start = marks.map((m) => ({ x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1, marks: [m] }));
  const tight = cluster(start, 17, () => true); // 6 mm
  // captions and notes stay with a nearby barcode block
  const merged = cluster(tight, 43, (a, b) => !(hasCode(a) && hasCode(b)));
  return merged
    .filter((g) => g.x1 - g.x0 > 28 && g.y1 - g.y0 > 14)
    .map((g) => ({
      x: g.x0 - 3, y: g.y0 - 3, width: g.x1 - g.x0 + 6, height: g.y1 - g.y0 + 6,
      envelope: envelopeOf(g.marks),
    }));
}
