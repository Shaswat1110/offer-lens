"use client";
// Attach a file: a quiet paperclip button, a chip that shows the file, and drag-and-drop.
// Reading happens in the browser (lib/files/readFile.ts). Only the text is used.
import { useCallback, useEffect, useRef, useState } from "react";
import { ACCEPT, FileReadError, KIND_LABEL, readFile, sizeLabel, type FileKind } from "@/lib/files/readFile";
import type { FileAttachment } from "@/lib/flow/types";

export type Picked = FileAttachment & { kind: FileKind };

/** Reads one file. Resolves with the result, or sets a plain message in `error`. */
export function useFileReader(onRead: (a: Picked) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onReadRef = useRef(onRead);
  useEffect(() => {
    onReadRef.current = onRead;
  });
  const pick = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const r = await readFile(file);
      onReadRef.current({ name: file.name, kind: r.kind, size: file.size, text: r.text, truncated: r.truncated, ...(r.pages ? { pages: r.pages } : {}) });
    } catch (e) {
      setError(e instanceof FileReadError ? e.message : "This file could not be read. Try another one.");
    } finally {
      setBusy(false);
    }
  }, []);
  return { pick, busy, error, clearError: () => setError(null) };
}

const clip = "M21 11.5l-8.6 8.6a5 5 0 0 1-7-7l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9";

/** Quiet paperclip button with a hidden file input. 44px tap target on phones. */
export function AttachButton({ onFile, disabled, busy }: { onFile: (f: File | undefined) => void; disabled?: boolean; busy?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        disabled={disabled || busy}
        aria-label="Attach a file"
        title="Attach a file (PDF, Word, Excel, CSV, text)"
        onClick={() => input.current?.click()}
        className="grid size-10 shrink-0 place-items-center rounded-full text-ink-2 transition-[background-color,color,transform] duration-150 hover:bg-ink/5 hover:text-ink active:scale-95 disabled:cursor-not-allowed disabled:text-ink-3 max-md:size-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]"
      >
        {busy ? (
          <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
        ) : (
          <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={clip} />
          </svg>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose a file to attach"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}

/** Name, type and size of an attached file. Pass onRemove to show the remove button (before sending). */
export function FileChip({ file, onRemove, tone = "light" }: { file: Pick<FileAttachment, "name" | "kind" | "size" | "truncated">; onRemove?: () => void; tone?: "light" | "dark" }) {
  const label = KIND_LABEL[file.kind as FileKind] ?? file.kind;
  return (
    <span className={`inline-flex max-w-full items-center gap-2 rounded-full border py-1 pl-3 pr-2 text-xs ${tone === "dark" ? "border-white/25 bg-white/10 text-white" : "border-line-strong bg-soft text-ink-2"}`}>
      <svg aria-hidden viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 3h7l4 4v14H7zM14 3v4h4" />
      </svg>
      <span className="min-w-0 truncate font-medium">{file.name}</span>
      <span className="shrink-0 opacity-75">
        {label} · {sizeLabel(file.size)}
        {file.truncated ? " · first part" : ""}
      </span>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${file.name}`} className="grid size-6 shrink-0 place-items-center rounded-full hover:bg-ink/10 max-md:size-8 focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]">
          <svg aria-hidden viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </span>
  );
}

/** Drop a file anywhere on the element. `over` is true while a file is dragged above it. */
export function useFileDrop(onFile: (f: File) => void, disabled?: boolean) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const has = (e: React.DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");
  const props = {
    onDragEnter: (e: React.DragEvent) => {
      if (disabled || !has(e)) return;
      e.preventDefault();
      depth.current++;
      setOver(true);
    },
    onDragOver: (e: React.DragEvent) => {
      if (disabled || !has(e)) return;
      e.preventDefault();
    },
    onDragLeave: (e: React.DragEvent) => {
      if (disabled || !has(e)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setOver(false);
    },
    onDrop: (e: React.DragEvent) => {
      if (disabled || !has(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f) onFile(f);
    },
  };
  return { over, props };
}
