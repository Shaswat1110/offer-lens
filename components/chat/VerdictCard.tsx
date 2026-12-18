"use client";
import { useMemo, useState } from "react";
import type { FlowState } from "@/lib/flow/types";
import { assessOffer, INVESTOR_CHECKS, knownTerms, type Level } from "@/lib/verdict";
import { RichText } from "./RichText";
import { Toggle } from "./ui";

const LOOK: Record<Level, { tag: string; box: string; pill: string; icon: string }> = {
  fair: { tag: "Looks fair", box: "border-[color-mix(in_srgb,var(--sage)_45%,var(--line))] bg-sage-soft/60", pill: "bg-sage-soft text-sage-ink", icon: "m5 10.5 3.2 3.2L15 7" },
  negotiate: { tag: "Negotiate first", box: "border-[var(--ol-gold,#C9A24A)] bg-[var(--ol-gold-soft,#f6ecd0)]/60", pill: "bg-[var(--ol-gold-soft,#f6ecd0)] text-[var(--ol-gold-ink,#7d5f17)]", icon: "M10 5.5v5M10 14.2v.1" },
  stop: { tag: "Not as written", box: "border-bad/40 bg-bad/5", pill: "bg-bad/10 text-bad", icon: "m6.5 6.5 7 7m0-7-7 7" },
};

/** The app's opinion: a clear answer first, then the reasons, what to ask for, and what it cannot judge. */
export function VerdictCard({ state, sources = true }: { state: FlowState; sources?: boolean }) {
  const [open, setOpen] = useState(false);
  const [checks, setChecks] = useState(false);
  const terms = state.terms;
  const v = useMemo(() => (terms ? assessOffer(terms, knownTerms(state.draft)) : null), [terms, state.draft]);
  if (!v || !terms) return null;
  const look = LOOK[v.level];
  const cited = v.concerns.filter((c) => c.source);
  const who = terms.investorName === "Investor" ? "this investor" : terms.investorName;
  return (
    <section aria-label="Opinion on this offer" data-level={v.level} className={`ol-enter space-y-4 rounded-[20px] border p-4 sm:p-5 ${look.box}`}>
      <div className="space-y-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${look.pill}`}>
          <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="10" cy="10" r="8" strokeWidth="1.6" /><path d={look.icon} /></svg>
          {look.tag}
        </span>
        <h3 className="font-serif text-2xl font-normal leading-tight tracking-[-0.01em] text-ink">{v.headline}</h3>
        <RichText text={v.summary} />
      </div>
      {v.concerns.length > 0 && (
        <ul className="space-y-2.5" aria-label="What works against you">
          {v.concerns.map((c) => (
            <li key={c.text} className="rounded-2xl bg-surface/80 p-3 text-sm leading-6 text-ink-2">
              <RichText text={c.text} />
              <p className="mt-0.5 font-medium text-ink">{c.ask}</p>
            </li>
          ))}
        </ul>
      )}
      {v.good.length > 0 && (
        <div>
          <p className="text-[13px] font-semibold text-ink">What is fine</p>
          <ul className="mt-1 space-y-1 text-sm text-ink-2">
            {v.good.map((g) => (
              <li key={g} className="flex gap-2">
                <span aria-hidden className="text-sage-ink">✓</span>
                {g}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-sm font-medium text-ink">{v.next}</p>
      {v.unknown.length > 0 && <p className="text-sm text-ink-2">Not stated, so not judged: {v.unknown.join(", ")}. Ask for these in writing. They can change my opinion.</p>}
      <div>
        <p className="text-[13px] font-semibold text-ink">Before you say yes to {who}</p>
        <p className="mt-0.5 text-sm text-ink-2">I only see the terms. I cannot tell you if they are a good partner, or if the valuation fits your market.</p>
        <Toggle open={checks} onClick={() => setChecks((x) => !x)}>{checks ? "Hide the checks" : "How to check them"}</Toggle>
        {checks && (
          <ul className="ol-enter mt-1 list-disc space-y-1 pl-5 text-sm text-ink-2">
            {INVESTOR_CHECKS.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="space-y-2 border-t border-line pt-3">
        <p className="text-xs leading-5 text-ink-3">This is a suggestion from fixed rules, not legal or financial advice. You decide.</p>
        {sources && cited.length > 0 && (
          <>
            <Toggle open={open} onClick={() => setOpen((x) => !x)}>{open ? "Hide sources" : "Show sources"}</Toggle>
            {open && (
              <ul className="space-y-1.5 text-xs leading-5 text-ink-2">
                {cited.map((c) => (
                  <li key={c.text}>
                    <a href={c.source!.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{c.source!.source}</a>: {c.source!.section}. Calling it a problem is this app&apos;s judgement.
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}
