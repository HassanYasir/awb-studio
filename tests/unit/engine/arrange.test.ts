import { describe, expect, it } from 'vitest';
import { arrange, Item } from '../../../src/core/engine/arrange';
import { envelopeFor, Profile, tweak } from '../../../src/core/engine/envelope';

const A4 = { width: 210, height: 297, margin: 5, gap: 4 }; // mm
const a6 = (profile: Profile): Item => ({
  id: profile, width: 105, height: 148, envelope: envelopeFor(profile), canRotate: true, quantity: 4,
});

describe('arrange', () => {
  it('shrinks simple labels to 4 per sheet', () => {
    const r = arrange([a6('simple')], A4);
    expect(r.sheets).toBe(1);
    expect(r.placements[0].scale).toBeGreaterThan(0.9);
  });

  it('keeps complex labels at 2 per sheet', () => {
    const r = arrange([a6('complex')], A4);
    expect(r.sheets).toBe(2);
    expect(r.placements.every((p) => p.scale >= 0.95)).toBe(true);
  });

  it('uses more paper when size matters most', () => {
    expect(arrange([a6('simple')], A4, 'largest').sheets).toBe(2);
  });

  it('reports items that cannot fit', () => {
    expect(arrange([{ ...a6('complex'), width: 400 }], A4).unplaced).toEqual(['complex']);
  });

  it('keeps user tweaks inside the safe range', () => {
    expect(tweak(envelopeFor('medium'), 0.2, 3)).toEqual({ minScale: 0.7, maxScale: 1 });
  });
});
