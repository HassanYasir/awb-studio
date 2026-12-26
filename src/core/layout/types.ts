export const A4 = { width: 595.28, height: 841.89 } as const; // PDF points
export type PerSheet = 1 | 2 | 4;
export type Turn = 0 | 90 | 180 | 270; // counter-clockwise
export type PageSize = { width: number; height: number; rotation: number }; // unrotated size + /Rotate
export type Placement = { x: number; y: number; width: number; height: number; turn: Turn };
export type SheetPlacement = Placement & { sheet: number };

export interface LayoutEngine {
  arrange(pages: PageSize[], perSheet: PerSheet): SheetPlacement[];
}
