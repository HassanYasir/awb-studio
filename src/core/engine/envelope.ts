export type Envelope = { minScale: number; maxScale: number }; // 1 = natural size
export type Profile = 'simple' | 'medium' | 'complex' | 'image' | 'vector';

// Starting guesses. Tune them by printing and scanning.
const PRESETS: Record<Profile, Envelope> = {
  simple: { minScale: 0.5, maxScale: 1 },
  medium: { minScale: 0.7, maxScale: 1 },
  complex: { minScale: 0.95, maxScale: 1 },
  image: { minScale: 0.3, maxScale: 1 },
  vector: { minScale: 0.2, maxScale: 2 },
};
const MIN_BAR_MM = 0.25; // narrowest bar or QR module
const MIN_TEXT_PT = 6;

export type Facts = { narrowBarMm?: number; smallestTextPt?: number; dpi?: number };

/** Measured facts, when known, replace the preset minimum. */
export function envelopeFor(profile: Profile, facts: Facts = {}): Envelope {
  const preset = PRESETS[profile];
  const limits: number[] = [];
  if (facts.narrowBarMm) limits.push(MIN_BAR_MM / facts.narrowBarMm);
  if (facts.smallestTextPt) limits.push(MIN_TEXT_PT / facts.smallestTextPt);
  const minScale = limits.length ? Math.max(...limits) : preset.minScale;
  const max = profile === 'image' && facts.dpi ? Math.max(1, facts.dpi / 200) : preset.maxScale;
  return { minScale, maxScale: Math.max(minScale, max) };
}

/** A user's range can narrow the safe envelope, never leave it. */
export function tweak(safe: Envelope, min = safe.minScale, max = safe.maxScale): Envelope {
  const clamp = (v: number) => Math.min(safe.maxScale, Math.max(safe.minScale, v));
  return { minScale: clamp(min), maxScale: Math.max(clamp(min), clamp(max)) };
}
