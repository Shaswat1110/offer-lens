// One entry point for every attachment. Runs in the browser: the file itself never goes to the server.
// Only the extracted text is used (and only a small part of it is sent with a chat question).

import { FileReadError } from "./errors";
import { clipText, parseCsv, parseDocx, parseJson, parsePlain, parseRtf, parseXlsx, MAX_TEXT_CHARS } from "./parsers";

export { FileReadError, MAX_TEXT_CHARS };
export type { FileErrorCode } from "./errors";

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export type FileKind = "pdf" | "docx" | "xlsx" | "csv" | "txt" | "md" | "rtf" | "json";
export type ReadResult = { text: string; kind: FileKind; truncated: boolean; pages?: number };

export const ACCEPT = ".pdf,.docx,.xlsx,.xls,.csv,.txt,.md,.markdown,.rtf,.json";
export const KIND_LABEL: Record<FileKind, string> = { pdf: "PDF", docx: "Word", xlsx: "Excel", csv: "CSV", txt: "Text", md: "Markdown", rtf: "RTF", json: "JSON" };

export const IMAGE_MESSAGE = "Pictures and scanned files are not supported yet. Paste the text instead, or use a text PDF.";
const EXT: Record<string, FileKind> = { pdf: "pdf", docx: "docx", xlsx: "xlsx", csv: "csv", tsv: "csv", txt: "txt", md: "md", markdown: "md", rtf: "rtf", json: "json" };
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|tiff?|heic|heif|svg|avif)$/i;

/** Picks the reader from the file name (the browser's MIME type is often empty or wrong). */
export function kindOf(file: { name: string; type?: string }): FileKind | "image" | "xls" | null {
  const name = file.name.toLowerCase();
  if (IMAGE_EXT.test(name) || (file.type ?? "").startsWith("image/")) return "image";
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1) : "";
  if (ext === "xls") return "xls";
  return EXT[ext] ?? null;
}

export function sizeLabel(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Checks name and size before any reading. Throws a plain FileReadError. */
export function checkFile(file: { name: string; size: number; type?: string }): FileKind {
  const k = kindOf(file);
  if (k === "image") throw new FileReadError(IMAGE_MESSAGE, "image");
  if (k === "xls") throw new FileReadError("Old .xls files are not supported. Open it in Excel or Sheets and save it as .xlsx, then try again.", "unsupported");
  if (!k) throw new FileReadError("This file type is not supported. Use PDF, Word (.docx), Excel (.xlsx), CSV, text, Markdown, RTF or JSON.", "unsupported");
  if (file.size === 0) throw new FileReadError("This file is empty.", "empty");
  if (file.size > MAX_FILE_BYTES) throw new FileReadError(`This file is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB.`, "too_big");
  return k;
}

async function readText(file: File): Promise<string> {
  return new TextDecoder("utf-8").decode(await file.arrayBuffer());
}

export async function readFile(file: File): Promise<ReadResult> {
  const kind = checkFile(file);
  let parsed: { text: string; truncated: boolean };
  let pages: number | undefined;
  switch (kind) {
    case "pdf": {
      const { readPdf, PdfError } = await import("@/lib/pdf");
      try {
        const r = await readPdf(file);
        parsed = clipText(r.text);
        pages = r.pages;
      } catch (e) {
        if (e instanceof PdfError) throw new FileReadError(e.message, e.code === "scanned" ? "scanned" : e.code === "password" ? "password" : e.code === "too_big" || e.code === "too_many_pages" ? "too_big" : e.code === "server" ? "server" : "corrupt");
        throw e;
      }
      break;
    }
    case "docx":
      parsed = await parseDocx(await file.arrayBuffer());
      break;
    case "xlsx":
      parsed = await parseXlsx(await file.arrayBuffer());
      break;
    case "csv":
      parsed = parseCsv(await readText(file));
      break;
    case "rtf":
      parsed = parseRtf(await readText(file));
      break;
    case "json":
      parsed = parseJson(await readText(file));
      break;
    default:
      parsed = parsePlain(await readText(file));
  }
  if (!parsed.text.trim()) throw new FileReadError("This file has no readable text in it.", "empty");
  return { text: parsed.text, kind, truncated: parsed.truncated, ...(pages ? { pages } : {}) };
}
