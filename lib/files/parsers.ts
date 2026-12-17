// Small, pure text readers for attached files. They run in the browser (and in tests).
// Heavy libraries (mammoth, read-excel-file) are loaded with dynamic import, so the first page stays light.

import { FileReadError } from "./errors";

export const MAX_TEXT_CHARS = 16_000; // same ceiling as POST /api/extract
export const MAX_SHEETS = 5;
export const MAX_ROWS = 200; // per sheet or CSV
export const MAX_COLS = 30;

export type Parsed = { text: string; truncated: boolean };

/** Cuts text to the limit at a word boundary. */
export function clipText(raw: string, max = MAX_TEXT_CHARS): Parsed {
  const text = raw.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length <= max) return { text, truncated: false };
  const cut = text.slice(0, max);
  const at = Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(" "));
  return { text: (at > max * 0.8 ? cut.slice(0, at) : cut).trimEnd(), truncated: true };
}

/** Plain text and Markdown: read as it is. */
export function parsePlain(raw: string): Parsed {
  // A binary file renamed to .txt is full of control characters.
  const sample = raw.slice(0, 4000);
  const bad = (sample.match(/[\u0000-\u0008\u000e-\u001f�]/g) ?? []).length;
  if (sample.length > 0 && bad / sample.length > 0.05) throw new FileReadError("This file does not look like text. It may be damaged or in another format.", "corrupt");
  return clipText(raw);
}

export function parseCsv(raw: string): Parsed {
  const base = parsePlain(raw);
  const lines = base.text.split("\n");
  if (lines.length <= MAX_ROWS) return base;
  const kept = clipText(lines.slice(0, MAX_ROWS).join("\n"));
  return { text: kept.text, truncated: true };
}

export function parseJson(raw: string): Parsed {
  let v: unknown;
  try {
    v = JSON.parse(raw.replace(/^﻿/, ""));
  } catch {
    throw new FileReadError("This JSON file could not be read. It may be damaged.", "corrupt");
  }
  return clipText(JSON.stringify(v, null, 1));
}

const RTF_SKIP = new Set(["fonttbl", "colortbl", "stylesheet", "info", "pict", "header", "footer", "themedata", "colorschememapping", "latentstyles", "datastore", "fldinst", "object", "xmlnstbl", "listtable", "listoverridetable", "rsidtbl", "generator"]);

/** Strips RTF markup and keeps the text. */
export function parseRtf(raw: string): Parsed {
  if (!/^\s*\{\\rtf/.test(raw)) throw new FileReadError("This RTF file could not be read. It may be damaged.", "corrupt");
  let out = "";
  const skipAt: number[] = []; // group depths that are hidden
  let depth = 0;
  let uc = 1; // chars to skip after \uN
  let skip = 0;
  const hidden = () => skipAt.length > 0;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (skip > 0 && ch !== "\\" && ch !== "{" && ch !== "}") {
      skip--;
      continue;
    }
    if (ch === "{") {
      depth++;
      // {\*\dest ...} and known destination groups are not body text
      const m = /^\{\\(\*\\)?([a-z]+)/i.exec(raw.slice(i, i + 40));
      if (m && (m[1] || RTF_SKIP.has(m[2].toLowerCase()))) skipAt.push(depth);
    } else if (ch === "}") {
      if (skipAt[skipAt.length - 1] === depth) skipAt.pop();
      depth--;
    } else if (ch === "\\") {
      const next = raw[i + 1];
      if (next === "\\" || next === "{" || next === "}") {
        if (!hidden()) out += next;
        i++;
      } else if (next === "'") {
        const code = parseInt(raw.slice(i + 2, i + 4), 16);
        if (!hidden() && !Number.isNaN(code)) out += String.fromCharCode(code);
        i += 3;
      } else {
        const m = /^\\([a-z]+)(-?\d+)? ?/i.exec(raw.slice(i, i + 40));
        if (!m) continue;
        const word = m[1].toLowerCase();
        if (!hidden()) {
          if (word === "par" || word === "line" || word === "row") out += "\n";
          else if (word === "tab" || word === "cell") out += "\t";
          else if (word === "u" && m[2]) {
            const n = parseInt(m[2], 10);
            out += String.fromCharCode(n < 0 ? n + 65536 : n);
            skip = uc;
          } else if (word === "emdash") out += "—";
          else if (word === "endash") out += "–";
          else if (word === "bullet") out += "•";
        }
        if (word === "uc" && m[2]) uc = parseInt(m[2], 10);
        i += m[0].length - 1;
      }
    } else if (ch !== "\n" && ch !== "\r" && !hidden()) out += ch;
  }
  return clipText(out);
}

type Cell = string | number | boolean | Date | null | undefined;

function cellText(c: Cell): string {
  if (c === null || c === undefined) return "";
  if (c instanceof Date) return Number.isNaN(c.getTime()) ? "" : c.toISOString().slice(0, 10);
  return String(c).replace(/\s+/g, " ").trim();
}

/** Turns sheets into compact text: one block per sheet, one line per row, cells joined by " | ". */
export function sheetsToText(sheets: { sheet: string; data: Cell[][] }[]): Parsed {
  let truncated = sheets.length > MAX_SHEETS;
  const blocks: string[] = [];
  for (const s of sheets.slice(0, MAX_SHEETS)) {
    const rows = s.data.map((r) => r.slice(0, MAX_COLS).map(cellText)).filter((r) => r.some((c) => c !== ""));
    if (s.data.some((r) => r.length > MAX_COLS)) truncated = true;
    if (rows.length > MAX_ROWS) truncated = true;
    const lines = rows.slice(0, MAX_ROWS).map((r) => {
      while (r.length && r[r.length - 1] === "") r.pop();
      return r.join(" | ");
    });
    blocks.push(`Sheet: ${s.sheet}\n${lines.join("\n")}`);
  }
  const clipped = clipText(blocks.join("\n\n"));
  return { text: clipped.text, truncated: truncated || clipped.truncated };
}

/** True when the bytes start with the Office "encrypted or old format" container (OLE). */
export function isOleContainer(bytes: Uint8Array): boolean {
  return bytes.length > 8 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
}
export function isZip(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

export async function parseDocx(buf: ArrayBuffer): Promise<Parsed> {
  const bytes = new Uint8Array(buf);
  if (isOleContainer(bytes)) throw new FileReadError("This Word file is password protected (or an old .doc file). Remove the password, save it as .docx and try again.", "password");
  if (!isZip(bytes)) throw new FileReadError("This Word file could not be read. It may be damaged.", "corrupt");
  let value: string;
  try {
    const mammoth = await import("mammoth");
    const api = (mammoth as unknown as { default?: typeof mammoth }).default ?? mammoth;
    // Browser builds read `arrayBuffer`; the Node build (tests) reads `buffer`. Both get the same bytes.
    value = (await api.extractRawText({ arrayBuffer: buf, buffer: buf } as Parameters<typeof api.extractRawText>[0])).value;
  } catch {
    throw new FileReadError("This Word file could not be read. It may be damaged.", "corrupt");
  }
  return clipText(value);
}

export async function parseXlsx(buf: ArrayBuffer): Promise<Parsed> {
  const bytes = new Uint8Array(buf);
  if (isOleContainer(bytes)) throw new FileReadError("This spreadsheet is password protected or an old .xls file. Save it as .xlsx without a password and try again.", "password");
  if (!isZip(bytes)) throw new FileReadError("This spreadsheet could not be read. It may be damaged.", "corrupt");
  let sheets: { sheet: string; data: Cell[][] }[];
  try {
    const mod = await import("read-excel-file/browser");
    sheets = (await mod.default(new Blob([buf]))) as unknown as { sheet: string; data: Cell[][] }[];
  } catch {
    throw new FileReadError("This spreadsheet could not be read. It may be damaged.", "corrupt");
  }
  return sheetsToText(sheets);
}
