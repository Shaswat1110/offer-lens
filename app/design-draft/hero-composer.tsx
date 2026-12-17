"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const SAMPLE = `Series A term sheet — Northwind Ventures
Investment: $2,000,000 for new preferred shares.
Pre-money valuation: $14,000,000, including a 10% option pool.
Liquidation preference: 2x, participating.
Anti-dilution: broad-based weighted average.`;

export function HeroComposer() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const empty = text.trim().length === 0;

  function send() {
    if (empty || sending) return;
    setSending(true);
    setTimeout(() => router.push("/design-draft/workspace"), 700);
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="rounded-2xl border border-line-strong bg-surface p-2 shadow-float transition-shadow duration-200 focus-within:border-accent focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_14%,transparent),var(--shadow-2)]">
        <label htmlFor="offer" className="sr-only">Paste your term sheet</label>
        <textarea
          id="offer" ref={ref} rows={4} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }}
          placeholder="Paste your investor's term sheet here…"
          className="block w-full resize-none rounded-xl bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink-3"
        />
        <div className="flex items-end justify-between gap-3 px-1 pb-1 pt-1">
          <div className="flex items-center gap-1 text-sm">
            <Button variant="quiet" type="button" onClick={() => { setText(SAMPLE); ref.current?.focus(); }}>Try a sample</Button>
            <Button variant="quiet" type="button">Upload PDF</Button>
          </div>
          <Button onClick={send} loading={sending} disabled={empty && !sending} disabledReason={undefined}>
            {sending ? "Reading…" : "Send"}
          </Button>
        </div>
      </div>
      <p className="mt-3 h-5 text-center text-xs text-ink-3" aria-live="polite">
        {empty ? "Paste an offer or try a sample to start." : "Press Ctrl + Enter to send."}
      </p>
    </div>
  );
}
