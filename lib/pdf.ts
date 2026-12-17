// Browser-side PDF text extraction with pdfjs-dist. The file never leaves the user's device.
// CLIENT ONLY: call from a client component or event handler. Scanned (image-only) PDFs are not supported.

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_PAGES = 30;
const MIN_CHARS_PER_PAGE = 40; // below this on average, treat the PDF as scanned

export type PdfErrorCode = "not_pdf" | "too_big" | "too_many_pages" | "scanned" | "password" | "unreadable" | "server";

export class PdfError extends Error {
  constructor(message: string, public code: PdfErrorCode) {
    super(message);
    this.name = "PdfError";
  }
}

export const SCANNED_MESSAGE =
  "This PDF looks like a scan (pictures of text), so it has no text to read. Scanned PDFs are not supported yet. Paste the text instead, or export a text PDF from the original document.";

/** Joins pdf.js text items into lines. Pure, so it can be tested without a browser. */
export function itemsToText(items: { str?: string; hasEOL?: boolean }[]): string {
  let out = "";
  for (const it of items) {
    if (typeof it.str !== "string") continue;
    out += it.str;
    out += it.hasEOL ? "\n" : it.str && !out.endsWith(" ") ? " " : "";
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
}

export function looksScanned(pageTexts: string[]): boolean {
  if (pageTexts.length === 0) return true;
  const chars = pageTexts.join("").replace(/\s/g, "").length;
  return chars / pageTexts.length < MIN_CHARS_PER_PAGE;
}

/** Reads the text and the page count. */
export async function readPdf(file: File): Promise<{ text: string; pages: number }> {
  if (typeof window === "undefined") throw new PdfError("PDF reading runs in the browser only.", "server");
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) throw new PdfError("Please choose a PDF file.", "not_pdf");
  if (file.size > MAX_PDF_BYTES) throw new PdfError(`This PDF is larger than ${MAX_PDF_BYTES / 1024 / 1024} MB.`, "too_big");

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  let doc;
  try {
    doc = await task.promise;
  } catch (e) {
    if ((e as { name?: string })?.name === "PasswordException") throw new PdfError("This PDF is password protected. Remove the password and try again.", "password");
    throw new PdfError("This PDF could not be read. It may be damaged.", "unreadable");
  }
  try {
    if (doc.numPages > MAX_PDF_PAGES) throw new PdfError(`This PDF has ${doc.numPages} pages. The limit is ${MAX_PDF_PAGES}.`, "too_many_pages");
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(itemsToText(content.items as { str?: string; hasEOL?: boolean }[]));
    }
    if (looksScanned(pages)) throw new PdfError(SCANNED_MESSAGE, "scanned");
    return { text: pages.join("\n\n"), pages: pages.length };
  } finally {
    void task.destroy();
  }
}

export async function extractPdfText(file: File): Promise<string> {
  return (await readPdf(file)).text;
}
