import { describe, expect, it } from 'vitest';
import { gridLayout, place } from '../../../src/core/layout/gridLayout';

describe('grid layout', () => {
  it('keeps a full A4 page inside the margins', () => {
    const p = place(595.28, 841.89, 0, 0, 1);
    expect(p.x).toBeGreaterThanOrEqual(14);
    expect(p.y).toBeGreaterThanOrEqual(14);
    expect(p.x + p.width).toBeLessThanOrEqual(595.28 - 14 + 0.01);
    expect(p.y + p.height).toBeLessThanOrEqual(841.89 - 14 + 0.01);
  });

  it('turns a landscape page to fill a portrait cell', () => {
    expect(place(842, 595, 0, 0, 4).turn).toBe(90);
  });

  it('starts a second sheet on the fifth page', () => {
    const pages = Array(5).fill({ width: 288, height: 432, rotation: 0 });
    expect(gridLayout.arrange(pages, 4).map((p) => p.sheet)).toEqual([0, 0, 0, 0, 1]);
  });
});
