"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { adapters } from "@/lib/flow/adapters";
import { createState, reduce } from "@/lib/flow/machine";
import { SAMPLE_TERM_SHEET } from "@/lib/flow/sample";
import type { InputKind } from "@/lib/flow/types";
import { getOfferStore } from "@/lib/storage";
import { HeroChart } from "./HeroChart";
import { PreferenceChips } from "./PreferenceChips";
import { Button, Tag } from "./ui";
import "./motion.css";

const STEPS = [
  { n: "1", title: "We read the offer", body: "Every term is pulled out with the exact sentence it came from.", you: false },
  { n: "2", title: "You check it", body: "The chat stops. You approve or fix each term. Nothing moves until you do.", you: true },
  { n: "3", title: "See the real deal", body: "Your payout at every sale price, with the formula shown.", you: false },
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
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px]"
        style={{ background: "radial-gradient(60% 60% at 18% 0%, color-mix(in srgb, var(--accent) 13%, transparent), transparent 70%), radial-gradient(45% 50% at 90% 10%, #ffd9c722, transparent 70%)" }}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8">
        <section className="pb-14 pt-8 text-center sm:pt-14">
          <div className="ol-enter"><Tag tone="info">For founders reading an investor offer</Tag></div>
          <h1 className="ol-enter mx-auto mt-5 max-w-3xl text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[64px]" style={delay(1)}>
            A bigger valuation can be <span className="font-serif text-[1.08em] font-normal italic text-accent">a worse deal.</span>
          </h1>
          <p className="ol-enter mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-2" style={delay(2)}>
            Paste your term sheet. See what you would really take home, before you sign.
          </p>

          <form
            className="ol-enter mx-auto mt-9 w-full max-w-2xl text-left"
            style={delay(3)}
            onSubmit={(e) => {
              e.preventDefault();
              if (!empty && !busy) void start(text, kind);
            }}
          >
            <div className="rounded-2xl border border-line-strong bg-surface p-2 shadow-float transition-shadow duration-200 focus-within:border-accent focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_14%,transparent),var(--shadow-2)]">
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
                className="block w-full resize-y rounded-xl bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink-3"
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
          <div className="ol-enter mt-5" style={delay(4)}><PreferenceChips /></div>
        </section>

        <section aria-labelledby="chart-h" className="ol-enter pb-16" style={delay(5)}>
          <div className="mx-auto max-w-4xl rounded-xl border border-line bg-surface p-5 shadow-card sm:p-7">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="chart-h" className="text-lg font-semibold tracking-tight text-ink">How much of the sale you keep</h2>
              <p className="text-sm text-ink-3">Same $2M raise. Two invented offers.</p>
            </div>
            <HeroChart />
          </div>
        </section>

        <section aria-labelledby="steps-h" className="pb-16">
          <h2 id="steps-h" className="sr-only">How it works</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.n} className="ol-enter" style={delay(6 + i)}>
                <div className={`h-full rounded-xl border p-5 transition-shadow duration-200 hover:shadow-float ${s.you ? "border-accent/50 bg-accent-soft/60" : "border-line bg-surface"}`}>
                  <div className="flex items-center justify-between">
                    <span className={`grid size-7 place-items-center rounded-full text-sm font-semibold ${s.you ? "bg-accent text-white" : "bg-soft text-ink-2"}`}>{s.n}</span>
                    {s.you && <Tag tone="info">You decide</Tag>}
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-label="Trust" className="border-t border-line py-8">
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-ink-3">
            <li>Every number shows its formula</li>
            <li>Every term quotes your document</li>
            <li>Free to use, no sign-in needed</li>
            <li>Nothing is ever sent to investors</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
