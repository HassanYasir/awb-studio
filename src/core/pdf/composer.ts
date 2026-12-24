import { PDFDocument, PageSizes } from "pdf-lib";
import { File, Paths } from "expo-file-system";
import { v4 as uuid } from "uuid";

/**
 * Creates a new A4 PDF where each source PDF's first page
 * is embedded, centered, and scaled to fit on its own A4 sheet.
 *
 * This is a COMPOSITION PROOF for Milestone 1 — not the final
 * AWB extraction. Detection/cropping comes in Milestone 2.
 */
export async function createA4TestPdf(sourceUris: string[]): Promise<string> {
  const output = await PDFDocument.create();

  for (const uri of sourceUris) {
    const sourceFile = new File(uri);
    const sourceBytes = await sourceFile.bytes();
    const sourceDoc = await PDFDocument.load(sourceBytes);

    const a4Page = output.addPage(PageSizes.A4);

    const embeddedPages = await output.embedPages(sourceDoc.getPages());
    const embedded = embeddedPages[0];

    const scale = Math.min(
      a4Page.getWidth() / embedded.width,
      a4Page.getHeight() / embedded.height
    );

    const drawWidth = embedded.width * scale;
    const drawHeight = embedded.height * scale;

    a4Page.drawPage(embedded, {
      x: (a4Page.getWidth() - drawWidth) / 2,
      y: (a4Page.getHeight() - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    });
  }

  const outputBytes = await output.save();
  const outFile = new File(Paths.document, `a4_test_${uuid()}.pdf`);
  await outFile.write(outputBytes);

  return outFile.uri;
}