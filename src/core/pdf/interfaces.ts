import type { PageSize, SheetPlacement } from '../layout/types';

export interface PdfInspector {
  inspect(bytes: Uint8Array): Promise<PageSize[]>;
}

export interface PdfComposer {
  /** placements follow the order of every page in every file */
  compose(files: Uint8Array[], placements: SheetPlacement[]): Promise<Uint8Array>;
}
