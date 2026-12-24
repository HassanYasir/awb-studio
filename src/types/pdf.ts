export interface PdfPageInfo {
  index: number;
  width: number;   // PDF points (1 pt = 1/72 inch)
  height: number;
}

export interface PdfDocumentInfo {
  pageCount: number;
  pages: PdfPageInfo[];
}

export interface ImportedPdf {
  id: string;
  name: string;
  uri: string;
  size: number;
}