"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createState, reduce } from "@/lib/flow/machine";
import { looksLikeOffer } from "@/lib/chat/offerDetect";
import { SEND_ATTACHMENT_CHARS, type ChatTurn } from "@/lib/chat/chatClient";
import type { FileAttachment } from "@/lib/flow/types";
import { SAMPLE_TERM_SHEET } from "@/lib/flow/sample";
import type { InputKind } from "@/lib/flow/types";
import { ACCEPT } from "@/lib/files/readFile";
import { getOfferStore } from "@/lib/storage";
import { AppFooter } from "./AppHeader";
import { PreferenceChips } from "./PreferenceChips";
import { FileChip, useFileDrop, useFileReader, type Picked } from "./Attach";
import { MessageBubble } from "./MessageBubble";
import { Button } from "./ui";
import { useSmallTalk } from "./useSmallTalk";
import { HeroArt } from "@/components/landing/Art";
import { LoopVideo, VideoProvider } from "@/components/landing/LoopVideo";
import { HeroPoster } from "@/components/landing/Posters";
import { FaqSection, FinalCta, FreeCard, ProofBand, SampleClauses, ThreeSteps, TrustSafety, TrustStrip, WhatItDoes, WhatItFinds, WhatYouGet, WhoFor } from "@/components/landing/Sections";
import "./motion.css";

const DEFAULT_FILE_QUESTION = "What should I know about this file for my fundraising?";


export function HomeHero({ videos = [] }: { videos?: readonly string[] }) {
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
  const fileInput = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [options, setOptions] = useState(false);
  /** An attached offer file: its text fills the box and a chip shows where it came from. */
  const [offerFile, setOfferFile] = useState<Picked | null>(null);
  // The box starts at two lines and grows with its text, up to about 12 lines.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    const max = 12 * 28;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [text]);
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
      setOfferFile(f);
      setHint(`Read the offer from ${f.name}. Press Send to start.`);
    } else {
      setOfferFile(null);
      setPending(f);
    }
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
  const off = busy || talk.busy;
  return (
    <VideoProvider value={videos}>
      <div className="flex flex-1 flex-col overflow-x-clip">
        {/* 1. Hero: headline, prompt card, quick chips, trust line */}
        <section className="relative isolate overflow-hidden">
          <HeroArt />
          <LoopVideo name="hero-loop" poster={<HeroPoster />} className="!absolute inset-0 -z-10" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40" style={{ background: "linear-gradient(180deg, transparent, var(--canvas))" }} />
          <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-28 text-center sm:px-8 sm:pb-24 sm:pt-36">
            <h1 className="hero-in font-serif text-[40px] font-normal leading-[1.08] tracking-[-0.01em] text-ink sm:text-[68px]" style={{ ["--i" as string]: 0 }}>
              Read the term sheet.
              <span className="gold-text block pb-[0.08em]">See the real deal.</span>
            </h1>
            <p className="hero-in mx-auto mt-6 max-w-xl text-lg leading-relaxed text-ink-2" style={{ ["--i" as string]: 1 }}>
              Offer Lens reads your investor term sheet, stops twice for your approval, and shows what you would really take home.
            </p>

            <div id="prompt" className="relative mx-auto mt-10 w-full scroll-mt-24 text-left">
              {(turns.length > 0 || talk.busy) && (
                <div role="log" aria-label="Chat" aria-live="polite" className="relative mb-3 max-h-80 space-y-3 overflow-y-auto rounded-2xl border border-line bg-surface/90 p-4 text-left">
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
                className="hero-in gold-card rounded-[28px] p-2.5 sm:p-3.5"
                style={{ ["--i" as string]: 2 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!empty && !busy && !talk.busy) void start(text, kind);
                }}
              >
                <div className={`glass rounded-[20px] p-2 transition-shadow duration-200 sm:p-3 ${drop.over ? "!border-ink" : ""} focus-within:shadow-[0_0_0_3px_rgb(15_30_46/0.25)]`}>
                  {drop.over && <p aria-hidden className="px-3 pt-1 text-sm font-medium text-accent-ink">Drop a file to attach it</p>}
                  {(pending || offerFile) && (
                    <div className="px-2 pt-1">
                      <FileChip
                        file={(pending ?? offerFile)!}
                        onRemove={() => {
                          if (pending) setPending(null);
                          else {
                            setOfferFile(null);
                            setText("");
                            setHint(null);
                          }
                        }}
                      />
                    </div>
                  )}
                  <label htmlFor="offer-text" className="sr-only">
                    Offer text
                  </label>
                  <textarea
                    ref={box}
                    id="offer-text"
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      setKind("paste");
                    }}
                    rows={2}
                    placeholder={turns.length ? "Paste the term sheet text here, or ask another question..." : "Paste the term sheet text here, or say hi..."}
                    className="block w-full resize-none rounded-xl bg-transparent px-3 py-2 text-[17px] leading-7 text-ink outline-none placeholder:text-ink-3 sm:text-[18px]"
                  />
                  {talk.error && (
                    <p role="alert" className="mx-2 mb-1 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
                      {talk.error}
                    </p>
                  )}
                  {(reader.error || hint) && (
                    <p role="alert" className={`px-3 pb-1 text-xs ${reader.error ? "text-bad" : "text-ink-2"}`}>
                      {reader.error ?? hint}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-3 px-1 pb-1 pt-1">
                    <button
                      type="button"
                      disabled={off || reader.busy}
                      aria-label="Attach a file"
                      title="Attach a file: PDF, Word, Excel, CSV, text"
                      onClick={() => fileInput.current?.click()}
                      className="grid size-10 shrink-0 place-items-center rounded-full border border-line-strong bg-white/70 text-ink-2 transition-[background-color,color,transform] duration-150 hover:bg-white hover:text-ink active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 max-md:size-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {reader.busy ? (
                        <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
                      ) : (
                        <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7-7l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9" /></svg>
                      )}
                    </button>
                    <div className="flex items-center gap-3">
                      {empty && <span aria-hidden className="hidden text-xs text-ink-3 sm:inline">Paste an offer or attach a file first.</span>}
                      <Button id="send" type="submit" variant="primary" loading={off} disabled={empty} disabledReason={empty ? "Paste an offer or attach a file first." : undefined} reasonHidden>
                        Send
                        <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10h12M11 5l5 5-5 5" /></svg>
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            </div>

            <div className="hero-in mt-5 flex flex-wrap justify-center gap-2.5" style={{ ["--i" as string]: 3 }}>
              <button type="button" className="pill-chip" disabled={off} onClick={() => void start(SAMPLE_TERM_SHEET, "sample")}>
                Try a sample
              </button>
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPT}
                className="sr-only"
                tabIndex={-1}
                aria-label="Choose a file to attach"
                onChange={(e) => {
                  void reader.pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <p className="hero-in mt-6 flex items-center justify-center gap-2 text-sm text-ink-2" style={{ ["--i" as string]: 4 }}>
              <span aria-hidden className="size-1.5 rounded-full bg-gold" />
              Free. No sign-in. You approve every step.
            </p>
            <div className="hero-in mt-3" style={{ ["--i" as string]: 5 }}>
              <button type="button" aria-expanded={options} aria-controls="answer-options" onClick={() => setOptions((v) => !v)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-md:h-11">
                Options
                <svg aria-hidden viewBox="0 0 20 20" className={`size-3.5 transition-transform duration-200 ${options ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 5 5 5-5" /></svg>
              </button>
              <div id="answer-options" data-open={options} inert={!options} className="faq-panel">
                <div><div className="pt-2"><PreferenceChips /></div></div>
              </div>
            </div>
          </div>
        </section>

        <TrustStrip />
        <ProofBand />
        <WhatItDoes />
        <ThreeSteps />
        <WhoFor />
        <WhatItFinds />
        <WhatYouGet />
        <SampleClauses />
        <TrustSafety />
        <FreeCard />
        <FaqSection />
        <FinalCta />

        <AppFooter />
      </div>
    </VideoProvider>
  );
}
