type Rect = { x: number; y: number; w: number; h: number };
const E = 1e-9;

export class Bin {
  private free: Rect[];
  constructor(w: number, h: number) {
    this.free = [{ x: 0, y: 0, w, h }];
  }

  /** Best short side fit. Returns null when there is no room. */
  insert(w: number, h: number, canRotate: boolean) {
    let best: (Rect & { rotated: boolean; score: number }) | null = null;
    for (const f of this.free) {
      for (const rotated of canRotate ? [false, true] : [false]) {
        const [rw, rh] = rotated ? [h, w] : [w, h];
        if (rw > f.w + E || rh > f.h + E) continue;
        const score = Math.min(f.w - rw, f.h - rh);
        if (!best || score < best.score) best = { x: f.x, y: f.y, w: rw, h: rh, rotated, score };
      }
    }
    if (best) this.split(best);
    return best;
  }

  private split(u: Rect) {
    const next: Rect[] = [];
    for (const f of this.free) {
      if (u.x >= f.x + f.w - E || u.x + u.w <= f.x + E || u.y >= f.y + f.h - E || u.y + u.h <= f.y + E) {
        next.push(f);
        continue;
      }
      if (u.x > f.x + E) next.push({ ...f, w: u.x - f.x });
      if (u.x + u.w < f.x + f.w - E) next.push({ ...f, x: u.x + u.w, w: f.x + f.w - u.x - u.w });
      if (u.y > f.y + E) next.push({ ...f, h: u.y - f.y });
      if (u.y + u.h < f.y + f.h - E) next.push({ ...f, y: u.y + u.h, h: f.y + f.h - u.y - u.h });
    }
    const inside = (a: Rect, b: Rect) =>
      a.x >= b.x - E && a.y >= b.y - E && a.x + a.w <= b.x + b.w + E && a.y + a.h <= b.y + b.h + E;
    this.free = next.filter(
      (a, i) => !next.some((b, j) => i !== j && inside(a, b) && (!inside(b, a) || j < i)),
    );
  }
}
