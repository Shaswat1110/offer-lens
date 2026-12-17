"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { adapters } from "@/lib/flow/adapters";
import { createState, reduce } from "@/lib/flow/machine";
import { SAMPLE_TERM_SHEET } from "@/lib/flow/sample";
import type { InputKind } from "@/lib/flow/types";
import { getOfferStore } from "@/lib/storage";
import { Disclaimer } from "./AppHeader";
import { PreferenceChips } from "./PreferenceChips";
import { Button } from "./ui";
import "./motion.css";

export function HomeHero() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<InputKind>("paste");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  async function start(body: string, k: InputKind) {
    setBusy(true);
    const id = crypto.randomUUID();
    const at = new Date().toISOString();
    await getOfferStore().save(reduce(createState(id, at), { type: "SUBMIT", text: body, kind: k, at }));
    router.push(`/chat/${id}`);
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    try {
      setText(await adapters.readPdf(f));
      setKind("pdf");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that file.");
    }
    if (file.current) file.current.value = "";
  }

  const empty = !text.trim();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="ol-enter space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">Is this offer really a good deal?</h1>
        <p className="text-base text-zinc-600">Paste an investor&apos;s term sheet. See what you would actually receive, and what to push back on.</p>
      </div>
      <form
        className="ol-enter space-y-3 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!empty && !busy) void start(text, kind);
        }}
      >
        <label htmlFor="offer-text" className="sr-only">
          Offer text
        </label>
        <textarea
          id="offer-text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setKind("paste");
          }}
          rows={7}
          placeholder="Paste the term sheet text here..."
          className="w-full resize-y rounded-md p-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-indigo-600"
        />
        {error && (
          <p role="alert" className="px-2 text-xs text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-4">
            <Button type="button" disabled={busy} onClick={() => void start(SAMPLE_TERM_SHEET, "sample")}>
              Try a sample
            </Button>
            <Button type="button" disabled={busy} onClick={() => file.current?.click()}>
              Upload PDF
            </Button>
            <input ref={file} type="file" accept=".pdf,.txt,application/pdf,text/plain" className="sr-only" tabIndex={-1} aria-label="Upload a PDF" onChange={(e) => void onFile(e.target.files?.[0])} />
          </div>
          <Button id="send" type="submit" variant="primary" loading={busy} disabled={empty} disabledReason={empty ? "Paste an offer first." : undefined}>
            Send
          </Button>
        </div>
      </form>
      <PreferenceChips />
      <Disclaimer />
    </main>
  );
}
