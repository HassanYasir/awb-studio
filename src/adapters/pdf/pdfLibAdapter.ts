import { PDFDocument } from "pdf-lib";
import { File } from "expo-file-system";
import type { PdfDocumentInfo } from "../../types/pdf";

export async function inspectPdf(uri: string): Promise<PdfDocumentInfo> {
  const file = new File(uri);
  const bytes = await file.bytes();

  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();

  return {
    pageCount: doc.getPageCount(),
    pages: pages.map((page, index) => {
      const { width, height } = page.getSize();
      return { index, width, height };
    }),
  };
}