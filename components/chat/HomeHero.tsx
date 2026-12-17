"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { adapters } from "@/lib/flow/adapters";
import { createState, reduce } from "@/lib/flow/machine";
import { SAMPLE_TERM_SHEET } from "@/lib/flow/sample";
import type { InputKind } from "@/lib/flow/types";
import { getOfferStore } from "@/lib/storage";
import { AppFooter } from "./AppHeader";
import { HeroChart } from "./HeroChart";
import { PaperFolds } from "./PaperFolds";
import { useInView } from "./useInView";
import { PreferenceChips } from "./PreferenceChips";
import { Button } from "./ui";
import "./motion.css";

const STEPS = [
  { n: "1", title: "We read the offer", body: "Every term is pulled out with the exact sentence it came from.", you: false },
  { n: "2", title: "You check it", body: "The chat stops. You approve or fix each term. Nothing moves until you do.", you: true },
  { n: "3", title: "See the real deal", body: "Your payout at every sale price, with the formula shown.", you: false },
];

const TRUST = [
  { title: "Every number shows its formula", d: "M5 4h14M5 9h9M5 14h14M5 19h6" },
  { title: "Every term quotes your document", d: "M7 7h4v4H7zM13 7h4v4h-4zM9 11c0 3-1 4-3 5M15 11c0 3-1 4-3 5" },
  { title: "Free to use, no sign-in needed", d: "M12 3v18M7 8c0-2 2-3 5-3s5 1 5 3-2 3-5 3-5 1-5 3 2 3 5 3 5-1 5-3" },
  { title: "Nothing is ever sent to investors", d: "M4 12 20 5l-4 15-4-6-8-2zM12 14l8-9" },
];

const delay = (i: number) => ({ animationDelay: `${i * 80}ms` });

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
  const [stepsRef, stepsSeen] = useInView<HTMLElement>();
  return (
    <div className="flex flex-1 flex-col">
      {/* 1. Hero: paper, contour lines, folded shapes behind the chat box */}
      <section className="grain relative isolate overflow-hidden">
        <div aria-hidden className="art-contours pointer-events-none absolute inset-0 -z-20 opacity-90" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full" style={{ background: "radial-gradient(70% 55% at 50% 38%, color-mix(in srgb, var(--canvas) 92%, transparent), transparent 75%)" }} />
        <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 text-center sm:px-8 sm:pb-28 sm:pt-16">
          <h1 className="ol-enter mx-auto max-w-3xl text-[42px] font-semibold leading-[1.03] tracking-[-0.03em] text-ink sm:text-[68px]" style={delay(0)}>
            A bigger valuation can be <span className="font-serif text-[1.1em] font-normal italic text-accent-ink">a worse deal.</span>
          </h1>
          <p className="ol-enter mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-2" style={delay(1)}>
            Paste your term sheet. See what you would really take home, before you sign.
          </p>

          <div className="relative mx-auto mt-10 w-full max-w-2xl">
            <PaperFolds />
            <form
              className="ol-enter relative text-left"
              style={delay(2)}
              onSubmit={(e) => {
                e.preventDefault();
                if (!empty && !busy) void start(text, kind);
              }}
            >
              <div className="rounded-xl border border-line-strong bg-surface p-2 shadow-float transition-shadow duration-200 focus-within:border-accent focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_16%,transparent),var(--shadow-2)]">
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
                  rows={5}
                  placeholder="Paste the term sheet text here..."
                  className="block w-full resize-y rounded-lg bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink-3"
                />
                {error && (
                  <p role="alert" className="px-3 pb-1 text-xs text-bad">
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap items-end justify-between gap-3 px-2 pb-1 pt-1">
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
              </div>
            </form>
          </div>
          <div className="ol-enter mt-6" style={delay(3)}><PreferenceChips /></div>
        </div>
      </section>

      {/* 2. The proof: a dark band, the chart draws when you reach it */}
      <section aria-labelledby="chart-h" className="relative overflow-hidden bg-ink text-canvas">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full opacity-30" style={{ background: "radial-gradient(closest-side, #c2562b, transparent)" }} />
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
          <div>
            <h2 id="chart-h" className="text-3xl font-semibold leading-tight tracking-[-0.02em] sm:text-5xl">
              Offer A looks bigger. <span className="font-serif font-normal italic text-[#f0b79c]">It pays you less.</span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-canvas/75">
              Same $2M raise, two invented offers. A has the higher valuation, but its 2x participating preference takes the investor&apos;s money out first, then a share again.
            </p>
          </div>
          <div className="rounded-xl bg-surface p-4 text-ink shadow-float sm:p-6">
            <HeroChart />
          </div>
        </div>
      </section>

      {/* 3. How it works: sand ground, the decision step is the big sage card */}
      <section ref={stepsRef} aria-labelledby="steps-h" className="bg-sand/70">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
          <h2 id="steps-h" className="max-w-xl text-3xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-4xl">
            The chat stops, and you decide.
          </h2>
          <div className="relative mt-12">
            <svg aria-hidden className="pointer-events-none absolute left-0 right-0 top-8 hidden h-3 w-full sm:block" preserveAspectRatio="none" viewBox="0 0 100 2">
              <path d="M12 1H88" pathLength={1} stroke="#cdbda5" strokeWidth="0.5" strokeDasharray="1.4 1.4" vectorEffect="non-scaling-stroke" fill="none" style={{ opacity: stepsSeen ? 1 : 0, transition: "opacity 800ms" }} />
            </svg>
            <ol className="grid items-stretch gap-4 sm:grid-cols-[1fr_1.25fr_1fr]">
              {STEPS.map((st, i) => (
                <li key={st.n} className={stepsSeen ? "ol-enter" : "opacity-0"} style={delay(i)}>
                  <div
                    className={`lift relative h-full rounded-xl border p-6 ${
                      st.you ? "border-sage bg-sage text-white sm:-my-3 sm:py-9" : "border-line bg-surface text-ink"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`grid size-8 place-items-center rounded-full text-sm font-semibold ${st.you ? "ol-ring bg-white text-sage-ink" : "bg-soft text-ink-2"}`}>{st.n}</span>
                      {st.you && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium">You decide</span>}
                    </div>
                    <h3 className="mt-5 text-xl font-semibold">{st.title}</h3>
                    <p className={`mt-1.5 text-[15px] leading-relaxed ${st.you ? "text-white/90" : "text-ink-2"}`}>{st.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 4. Sample preview: what the checkpoint looks like */}
      <section aria-labelledby="peek-h" className="relative isolate overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div>
            <h2 id="peek-h" className="text-3xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-4xl">
              Every term comes with <span className="font-serif font-normal italic text-accent-ink">its quote.</span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-2">
              If the AI is unsure, the row turns amber and says so. You fix it or approve it. Your edits go into a decision log.
            </p>
          </div>
          <div className="relative">
            <div aria-hidden className="absolute -inset-4 -z-10 rotate-0 rounded-xl bg-accent-soft/70 sm:-inset-6" style={{ clipPath: "polygon(4% 0, 100% 6%, 96% 100%, 0 94%)" }} />
            <div className="lift rounded-xl border border-line bg-surface shadow-float" aria-label="Example of Checkpoint 1">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="ol-ring grid size-6 place-items-center rounded-full bg-sage text-xs font-semibold text-white">1</span>
                  <span className="text-[15px] font-semibold text-ink">Checkpoint 1: confirm the terms</span>
                </div>
                <span className="rounded-full bg-sage-soft px-2 py-0.5 text-xs font-medium text-sage-ink">Waiting for you</span>
              </div>
              <ul className="divide-y divide-line px-5">
                {[
                  { k: "Pre-money valuation", v: "$10,000,000", q: "Pre-money valuation: $10,000,000", warn: false },
                  { k: "Liquidation preference", v: "2x, full participating", q: "Liquidation preference: 2x, participating without a cap.", warn: false },
                  { k: "Option pool", v: "15%", q: "…reserve an option pool of approximately 15%…", warn: true },
                ].map((r) => (
                  <li key={r.k} className={`py-3 ${r.warn ? "-mx-3 rounded-lg bg-warn-soft px-3" : ""}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">{r.k}</span>
                      <span className="font-mono text-[13px] text-ink">{r.v}</span>
                    </div>
                    <p className="mt-1 border-l-2 border-line-strong pl-2.5 text-[13px] italic leading-snug text-ink-3">&ldquo;{r.q}&rdquo;</p>
                    {r.warn && <p className="mt-1.5 text-xs font-medium text-warn">Check this: 58% sure</p>}
                  </li>
                ))}
              </ul>
              <div className="rounded-b-xl border-t border-line bg-soft/60 px-5 py-3 text-xs text-ink-3">The chat is paused until you approve.</div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Trust strip */}
      <section aria-label="Trust" className="border-y border-line bg-surface-soft" style={{ background: "var(--surface-soft)" }}>
        <ul className="mx-auto grid w-full max-w-6xl gap-x-8 gap-y-6 px-4 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          {TRUST.map((t) => (
            <li key={t.title} className="flex items-start gap-3">
              <svg aria-hidden viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0 text-sage" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={t.d} /></svg>
              <span className="text-[15px] font-medium leading-snug text-ink">{t.title}</span>
            </li>
          ))}
        </ul>
      </section>

      <AppFooter tone="dark" />
    </div>
  );
}
