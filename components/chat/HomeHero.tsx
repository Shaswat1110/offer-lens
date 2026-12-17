"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createState, reduce } from "@/lib/flow/machine";
import { looksLikeOffer } from "@/lib/chat/offerDetect";
import { SEND_ATTACHMENT_CHARS, type ChatTurn } from "@/lib/chat/chatClient";
import type { FileAttachment } from "@/lib/flow/types";
import { SAMPLE_TERM_SHEET } from "@/lib/flow/sample";
import type { InputKind } from "@/lib/flow/types";
import { getOfferStore } from "@/lib/storage";
import { AppFooter } from "./AppHeader";
import { FlowLines } from "./FlowLines";
import { HeroChart } from "./HeroChart";
import { Reveal, RevealWords } from "./Reveal";
import { PaperFolds } from "./PaperFolds";
import { PreferenceChips } from "./PreferenceChips";
import { AttachButton, FileChip, useFileDrop, useFileReader, type Picked } from "./Attach";
import { MessageBubble } from "./MessageBubble";
import { Button } from "./ui";
import { useSmallTalk } from "./useSmallTalk";
import "./motion.css";

const STEPS = [
  { n: "1", title: "We read the offer", body: "Every term is pulled out with the exact sentence it came from.", you: false, tone: "bg-gradient-to-br from-surface via-surface to-accent-soft", icon: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" },
  { n: "2", title: "You check it", body: "The chat stops. You approve or fix each term. Nothing moves until you do.", you: true, tone: "", icon: "M5 12.5l4.5 4.5L19 7.5" },
  { n: "3", title: "See the real deal", body: "Your payout at every sale price, with the formula shown.", you: false, tone: "bg-gradient-to-br from-surface via-surface to-blue-soft", icon: "M4 19V5M4 19h16M8 15l4-5 3 3 5-7" },
];

const TRUST = [
  { title: "Every number shows its formula", d: "M5 4h14M5 9h9M5 14h14M5 19h6", tile: "bg-accent-soft text-accent-ink", card: "from-surface to-accent-soft/50" },
  { title: "Every term quotes your document", d: "M7 7h4v4H7zM13 7h4v4h-4zM9 11c0 3-1 4-3 5M15 11c0 3-1 4-3 5", tile: "bg-sage-soft text-sage-ink", card: "from-surface to-sage-soft/60" },
  { title: "Free to use, no sign-in needed", d: "M12 2.5v3M12 18.5v3M16.5 8c0-1.7-2-3-4.5-3S7.5 6.2 7.5 8s1.9 2.6 4.5 3 4.5 1.3 4.5 3.2-2 3.3-4.5 3.3-4.5-1.3-4.5-3", tile: "bg-blue-soft text-blue-ink", card: "from-surface to-blue-soft/60" },
  { title: "Nothing is ever sent to investors", d: "M4 12 20 5l-4 15-4-6-8-2zM12 14l8-9", tile: "bg-warn-soft text-warn", card: "from-surface to-warn-soft/60" },
];

const DEFAULT_FILE_QUESTION = "What should I know about this file for my fundraising?";

const delay = (i: number) => ({ animationDelay: `${i * 80}ms` });

export function HomeHero() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<InputKind>("paste");
  const [busy, setBusy] = useState(false);
  /** Small talk before an offer. Saved with the offer when it is sent. */
  const [turns, setTurns] = useState<{ q: string; a: string; at: string; file?: FileAttachment }[]>([]);
  /** A file that is not an offer. It goes with the next question as context. */
  const [pending, setPending] = useState<Picked | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const talk = useSmallTalk();
  // The page stays mounted when you come back with the browser back button, so clear the sending state.
  useEffect(() => {
    const t = setTimeout(() => setBusy(false), 0);
    return () => clearTimeout(t);
  }, []);
  const reader = useFileReader((f) => {
    setHint(null);
    if (looksLikeOffer(f.text)) {
      // An offer file fills the box, like pasted text.
      setText(f.text);
      setKind(f.kind === "pdf" ? "pdf" : "paste");
      setPending(null);
      setHint(`Read the offer from ${f.name}. Press Send to start.`);
    } else setPending(f);
  });
  const drop = useFileDrop((f) => void reader.pick(f), busy || talk.busy);

  async function start(body: string, k: InputKind) {
    if (talk.busy) return;
    if (k === "paste" && (!looksLikeOffer(body) || (pending && !body.trim()))) {
      // Not an offer: talk to the assistant, keep the box open for the offer.
      const q = body.trim() || DEFAULT_FILE_QUESTION;
      const sent = pending;
      const file = sent ?? [...turns].reverse().find((t) => t.file?.text)?.file ?? null;
      const history: ChatTurn[] = turns.flatMap((t) => [{ role: "user" as const, content: t.q }, { role: "assistant" as const, content: t.a }]);
      setText("");
      setPending(null);
      setHint(null);
      const a = await talk.ask(q, history, undefined, file ? { name: file.name, kind: file.kind, text: file.text.slice(0, SEND_ATTACHMENT_CHARS) } : null);
      if (a) setTurns((x) => [...x, { q, a, at: new Date().toISOString(), ...(sent ? { file: { ...sent, text: sent.text.slice(0, SEND_ATTACHMENT_CHARS) } } : {}) }]);
      else {
        setText(body.trim());
        setPending(sent);
      }
      return;
    }
    setBusy(true);
    const id = crypto.randomUUID();
    const at = new Date().toISOString();
    let s = createState(id, at);
    for (const t of turns) s = reduce(s, { type: "CHAT_TURN", question: t.q, answer: t.a, attachment: t.file, at: t.at });
    await getOfferStore().save(reduce(s, { type: "SUBMIT", text: body, kind: k, at }));
    router.push(`/chat/${id}`);
  }

  const empty = !text.trim() && !pending;
  return (
    <div className="flex flex-1 flex-col">
      {/* 1. Hero: paper, contour lines, folded shapes behind the chat box */}
      <section className="grain relative isolate overflow-hidden">
        <div aria-hidden className="art-contours pointer-events-none absolute inset-0 -z-20 opacity-90" />
        <div aria-hidden className="flow-drift pointer-events-none absolute inset-x-[-4%] inset-y-0 -z-10 text-accent/35"><FlowLines count={10} height={720} /></div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full" style={{ background: "radial-gradient(70% 55% at 50% 38%, color-mix(in srgb, var(--canvas) 92%, transparent), transparent 75%)" }} />
        <div className="hero-out mx-auto w-full max-w-6xl px-4 pb-24 pt-28 text-center sm:px-8 sm:pb-32 sm:pt-36">
          <h1 className="ol-enter mx-auto max-w-3xl text-[42px] font-semibold leading-[1.03] tracking-[-0.03em] text-ink sm:text-[68px]" style={delay(0)}>
            A bigger valuation can be <span className="font-serif text-[1.1em] font-normal italic text-accent-ink">a worse deal.</span>
          </h1>
          <p className="ol-enter mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-2" style={delay(1)}>
            Paste your term sheet. See what you would really take home, before you sign.
          </p>

          <div className="relative mx-auto mt-10 w-full max-w-2xl">
            <PaperFolds />
            {(turns.length > 0 || talk.busy) && (
              <div role="log" aria-label="Chat" aria-live="polite" className="relative mb-3 max-h-80 space-y-3 overflow-y-auto rounded-xl border border-line bg-surface/90 p-4 text-left">
                {turns.map((t, i) => (
                  <div key={t.at + i} className="space-y-3">
                    <MessageBubble message={{ id: `q${i}`, role: "user", text: t.q, attachment: t.file, at: t.at }} stream={false} startOpen={false} />
                    <MessageBubble message={{ id: `a${i}`, role: "assistant", text: t.a, at: t.at }} stream={false} startOpen={false} />
                  </div>
                ))}
                {talk.question && <MessageBubble message={{ id: "pq", role: "user", text: talk.question, at: "" }} stream={false} startOpen={false} />}
                {talk.busy && <MessageBubble message={{ id: "pa", role: "assistant", text: talk.partial || "Thinking...", at: "" }} stream={false} startOpen={false} />}
              </div>
            )}
            <form
              {...drop.props}
              className="ol-enter relative text-left"
              style={delay(2)}
              onSubmit={(e) => {
                e.preventDefault();
                if (!empty && !busy && !talk.busy) void start(text, kind);
              }}
            >
              <div className={`rounded-xl border bg-surface p-2 shadow-float ${drop.over ? "border-accent" : "border-line-strong"} transition-shadow duration-200 focus-within:border-accent focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_16%,transparent),var(--shadow-2)]`}>
                {drop.over && <p aria-hidden className="px-3 pt-1 text-sm font-medium text-accent-ink">Drop a file to attach it</p>}
                {pending && (
                  <div className="px-2 pt-1">
                    <FileChip file={pending} onRemove={() => setPending(null)} />
                  </div>
                )}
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
                  placeholder={turns.length ? "Paste the term sheet text here, or ask another question..." : "Paste the term sheet text here, or say hi..."}
                  className="block w-full resize-y rounded-lg bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink-3"
                />
                {talk.error && (
                  <p role="alert" className="mx-2 mb-1 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
                    {talk.error}
                  </p>
                )}
                {(reader.error || hint) && (
                  <p role="alert" className={`px-3 pb-1 text-xs ${reader.error ? "text-bad" : "text-ink-2"}`}>
                    {reader.error ?? hint}
                  </p>
                )}
                <div className="flex flex-wrap items-end justify-between gap-3 px-2 pb-1 pt-1">
                  <div className="flex items-center gap-4">
                    <Button type="button" disabled={busy || talk.busy} onClick={() => void start(SAMPLE_TERM_SHEET, "sample")}>
                      Try a sample
                    </Button>
                    <AttachButton onFile={(f) => void reader.pick(f)} busy={reader.busy} disabled={busy || talk.busy} />
                  </div>
                  <Button id="send" type="submit" variant="primary" loading={busy || talk.busy} disabled={empty} disabledReason={empty ? "Paste an offer or attach a file first." : undefined}>
                    Send
                  </Button>
                </div>
              </div>
            </form>
          </div>
          <div className="ol-enter mt-6" style={delay(3)}><PreferenceChips /></div>
        </div>
      </section>

      {/* 2. The proof: the paper fades into espresso, the headline rises word by word, the chart draws when reached */}
      <section aria-labelledby="chart-h" className="relative overflow-hidden text-canvas">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-32 top-44 bg-ink" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-44" style={{ background: "linear-gradient(180deg, transparent, color-mix(in srgb, var(--ink) 18%, transparent) 30%, color-mix(in srgb, var(--ink) 60%, transparent) 65%, var(--ink))" }} />
        <div aria-hidden className="parallax pointer-events-none absolute -right-24 top-10 size-[460px] rounded-full opacity-35" style={{ background: "radial-gradient(closest-side, #c2562b, transparent)" }} />
        <div aria-hidden className="flow-drift pointer-events-none absolute inset-x-[-4%] inset-y-0 text-canvas/20"><FlowLines count={9} height={640} /></div>
        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 pb-20 pt-36 sm:px-8 sm:pb-28 sm:pt-44 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
          <div>
            <RevealWords
              id="chart-h"
              className="text-3xl font-semibold leading-tight tracking-[-0.02em] sm:text-5xl"
              parts={["A bigger valuation.", { text: "A smaller payout.", className: "font-serif font-normal italic text-[#f0b79c]" }]}
            />
            <Reveal delay={350}>
              <p className="mt-5 max-w-md text-base leading-relaxed text-canvas/75">
                Both offers raise $2M. Offer A values your company higher ($10M against $8M), but it comes with a 2x participating preference: the investor takes back double their money first, then shares in what is left. So in any sale up to $100M, you keep less with Offer A.
              </p>
            </Reveal>
          </div>
          <Reveal variant="right" delay={150}>
            <div className="rounded-xl bg-surface p-4 text-ink shadow-float sm:p-6">
              <HeroChart />
            </div>
          </Reveal>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-32" style={{ background: "linear-gradient(0deg, transparent, color-mix(in srgb, var(--ink) 60%, transparent) 35%, var(--ink))" }} />
      </section>

      {/* 3. How it works: sand ground, strings in clay, the decision step is the big sage card */}
      <section aria-labelledby="steps-h" className="relative overflow-hidden" style={{ background: "color-mix(in srgb, var(--sand) 55%, transparent)" }}>
        <div aria-hidden className="flow-drift pointer-events-none absolute inset-x-[-4%] inset-y-0 text-accent/25"><FlowLines count={8} height={560} /></div>
        <div className="relative mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
          <RevealWords id="steps-h" className="max-w-xl text-3xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-5xl" parts={["The chat stops,", { text: "and you decide.", className: "font-serif font-normal italic text-accent-ink" }]} />
          <div className="relative mt-12">
            <ol className="grid items-stretch gap-4 sm:grid-cols-[1fr_1.25fr_1fr]">
              {STEPS.map((st, i) => (
                <li key={st.n}>
                  <Reveal variant={i === 0 ? "left" : i === 2 ? "right" : "scale"} delay={i * 120} className="h-full">
                    <div className={`lift relative h-full overflow-hidden rounded-xl border p-6 ${st.you ? "border-sage bg-gradient-to-br from-[#6b8a5d] to-sage text-white sm:-my-3 sm:py-9" : `border-line text-ink ${st.tone}`}`}>
                      <svg aria-hidden viewBox="0 0 24 24" className={`pointer-events-none absolute -bottom-3 -right-3 size-28 ${st.you ? "text-white/15" : "text-ink/[0.06]"}`} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d={st.icon} /></svg>
                      <div className="relative flex items-center justify-between">
                        <span className={`grid size-8 place-items-center rounded-full text-sm font-semibold ${st.you ? "ol-ring bg-white text-sage-ink" : "bg-soft text-ink-2"}`}>{st.n}</span>
                        {st.you && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium">You decide</span>}
                      </div>
                      <h3 className="relative mt-5 text-xl font-semibold">{st.title}</h3>
                      <p className={`relative mt-1.5 text-[15px] leading-relaxed ${st.you ? "text-white/90" : "text-ink-2"}`}>{st.body}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-28" style={{ background: "linear-gradient(180deg, transparent, color-mix(in srgb, var(--canvas) 30%, transparent))" }} />
      </section>

      {/* 4. Sample preview: what the checkpoint looks like */}
      <section aria-labelledby="peek-h" className="relative isolate overflow-hidden">
        <div aria-hidden className="flow-drift pointer-events-none absolute inset-x-[-4%] inset-y-0 -z-10 text-sage/30"><FlowLines count={8} height={560} /></div>
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div>
            <RevealWords id="peek-h" className="text-3xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-5xl" parts={["Every term comes with", { text: "its quote.", className: "font-serif font-normal italic text-accent-ink" }]} />
            <Reveal delay={300}>
              <p className="mt-4 max-w-md text-base leading-relaxed text-ink-2">If the AI is unsure, the row turns amber and says so. You fix it or approve it. Your edits go into a decision log.</p>
            </Reveal>
          </div>
          <Reveal variant="right" delay={100}>
            <div className="relative">
              <div aria-hidden className="parallax absolute -inset-4 -z-10 rounded-xl bg-accent-soft/80 sm:-inset-6" style={{ clipPath: "polygon(4% 0, 100% 6%, 96% 100%, 0 94%)" }} />
              <div className="lift rounded-xl border border-line bg-surface shadow-float" aria-label="Example of Checkpoint 1">
                <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="ol-ring grid size-6 shrink-0 place-items-center rounded-full bg-sage text-xs font-semibold text-white">1</span>
                    <span className="text-[15px] font-semibold text-ink">Checkpoint 1: confirm the terms</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-sage-soft px-2 py-0.5 text-xs font-medium text-sage-ink">Waiting for you</span>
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
                        <span className="text-sm font-semibold text-ink">{r.v}</span>
                      </div>
                      <p className="mt-1 border-l-2 border-line-strong pl-2.5 text-[13px] italic leading-snug text-ink-3">&ldquo;{r.q}&rdquo;</p>
                      {r.warn && <p className="mt-1.5 text-xs font-medium text-warn">Check this: 58% sure</p>}
                    </li>
                  ))}
                </ul>
                <div className="rounded-b-xl border-t border-line bg-soft/60 px-5 py-3 text-xs text-ink-3">The chat is paused until you approve.</div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. Trust strip */}
      <section aria-label="Trust" className="relative overflow-hidden">
        <div aria-hidden className="flow-drift pointer-events-none absolute inset-x-[-4%] inset-y-0 text-ink/10"><FlowLines count={5} height={240} /></div>
        <ul className="relative mx-auto grid w-full max-w-6xl gap-4 px-4 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          {TRUST.map((t, i) => (
            <li key={t.title}>
              <Reveal delay={i * 110} className="h-full">
                <div className={`lift flex h-full items-start gap-3 rounded-xl border border-line bg-gradient-to-br p-4 ${t.card}`}>
                  <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${t.tile}`}>
                    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={t.d} /></svg>
                  </span>
                  <span className="pt-1.5 text-[15px] font-medium leading-snug text-ink">{t.title}</span>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <AppFooter tone="dark" />
    </div>
  );
}
