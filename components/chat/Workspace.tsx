"use client";
import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { isPaused } from "@/lib/flow/machine";
import { isDocument } from "@/lib/chat/gather";
import { dropFirst, peekFirst, type Queued } from "@/lib/chat/queue";
import { visibleById } from "@/lib/visibleById";
import { looksLikeOffer } from "@/lib/chat/offerDetect";
import type { FlowState, FlowStep } from "@/lib/flow/types";
import { SaveOffersPrompt } from "@/components/auth/SaveOffersPrompt";
import { pillBtn } from "@/components/auth/AccountMenuLink";
import { AppFooter, AppHeader, Disclaimer } from "./AppHeader";
import { BriefView } from "./BriefView";
import { ChartsSlot } from "./ChartsSlot";
import { DecisionLog } from "./DecisionLog";
import { ExportsCard } from "./ExportsCard";
import { AttachButton, FileChip, useFileDrop, useFileReader, type Picked } from "./Attach";
import { MessageBubble, TypingBubble } from "./MessageBubble";
import { PayoutInline } from "./PayoutInline";
import { PrioritiesCard } from "./PrioritiesCard";
import { DEFAULT_WIDTH, loadWidth, SplitHandle } from "./SplitHandle";
import { TermsCard } from "./TermsCard";
import { VerdictCard } from "./VerdictCard";
import { Button, PageShell, Tag, QuietLink, PrimaryLink } from "./ui";
import { useConversation } from "./useConversation";
import { useFlow } from "./useFlow";
import { useSmallTalk } from "./useSmallTalk";
import { usePrefs } from "./usePrefs";
import "./motion.css";
import "../../app/app-theme.css";

const WORKING: Partial<Record<FlowStep, string>> = {
  extracting: "Reading the offer",
  payout: "Calculating what you receive",
  compare: "Comparing with your saved offers",
  negotiation: "Finding what to ask for",
  exports: "Building your brief",
};

function StatusBar({ state }: { state: FlowState }) {
  const work = !state.done && WORKING[state.step];
  let body: React.ReactNode = null;
  if (work) {
    body = (
      <>
        <span aria-hidden className="inline-flex gap-1">
          <span className="ol-dot size-1.5 rounded-full bg-[var(--ol-gold,#C9A24A)]" />
          <span className="ol-dot size-1.5 rounded-full bg-accent" />
          <span className="ol-dot size-1.5 rounded-full bg-accent" />
        </span>
        {work}...
      </>
    );
  } else if (isPaused(state)) {
    body = <>Paused at {state.step === "checkpoint1" ? "Checkpoint 1" : "Checkpoint 2"}. The chat continues only after you approve.</>;
  } else if (state.done) {
    body = <>Done. Your decisions are saved.</>;
  } else if (state.step === "input" && state.error) {
    body = <>That did not work. <QuietLink href="/">Try another offer</QuietLink></>;
  }
  return (
    <div role="status" aria-live="polite" className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 py-1 text-xs text-ink-2">
      {body}
      {state.extraction && <SaveOffersPrompt next={`/chat/${state.id}`} />}
    </div>
  );
}

/** Free text box. It takes an offer, single details, corrections or questions. Approving stays an explicit act of the founder. */
function Composer({ state, convo, error, attachRef, initial }: { initial: Queued | null; state: FlowState; convo: ReturnType<typeof useConversation>; error: string | null; attachRef: MutableRefObject<((f: File) => void) | null> }) {
  const [text, setText] = useState(initial?.text ?? "");
  const [hint, setHint] = useState<string | null>(null);
  const [pending, setPending] = useState<Picked | null>((initial?.file as Picked | undefined) ?? null);
  const fromFile = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const atInput = state.step === "input";
  const reader = useFileReader((f) => {
    setHint(null);
    // An offer file at the input step fills the box, like pasted text. Anywhere else a file is only context for a question.
    if (atInput && looksLikeOffer(f.text)) {
      setText(f.text);
      fromFile.current = true;
      setPending(null);
      setHint(`Read the offer from ${f.name}. Press Send to start.`);
    } else {
      setPending(f);
      if (!atInput && looksLikeOffer(f.text)) setHint("This chat already has an offer. The file is used as context for your question only.");
    }
  });
  const pick = reader.pick;
  useEffect(() => {
    attachRef.current = (f) => void pick(f);
    return () => {
      attachRef.current = null;
    };
  }, [attachRef, pick]);

  async function send() {
    const typed = text.trim();
    const sent = pending;
    if ((!typed && !sent) || convo.busy) return;
    setHint(null);
    reader.clearError();
    if (!atInput && isDocument(typed) && looksLikeOffer(typed)) {
      setHint("This chat already has an offer. To read another one, start a new chat from the home page.");
      return;
    }
    setText("");
    setPending(null);
    const ok = await convo.send(typed, sent, fromFile.current);
    if (ok) fromFile.current = false;
    else {
      setText(typed);
      setPending(sent);
    }
  }
  const label = atInput
    ? state.gather?.asked
      ? "Type your answer, or ask a question"
      : "Type what you know, paste an offer, or ask a question"
    : state.step === "checkpoint1"
      ? "Correct a term, ask a question, or type approve"
      : "Ask a question about your offer";
  const canSend = !!text.trim() || !!pending;
  // Grow with the text, up to the CSS max-height.
  useEffect(() => {
    const t = box.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight}px`;
  }, [text]);
  return (
    <form
      className="px-4 pb-3 pt-2 sm:px-6"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <label htmlFor="chat-input" className="sr-only">{label}</label>
      {pending && (
        <div className="mb-2">
          <FileChip file={pending} onRemove={() => setPending(null)} />
        </div>
      )}
      <div className="ol-composer">
        <textarea
          ref={box}
          id="chat-input"
          rows={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            fromFile.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={`${pending ? "Ask about this file" : label}...`}
        />
        <div className="ol-composer-row">
          <AttachButton onFile={(f) => void pick(f)} busy={reader.busy} disabled={convo.busy} />
          <Button type="submit" variant={atInput ? "primary" : "quiet"} loading={convo.busy} disabled={!canSend} className={`ol-send ${atInput ? "" : "ol-ghost"}`}>
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5m0 0-6 6m6-6 6 6" /></svg>
            <span className="sr-only">Send</span>
          </Button>
        </div>
      </div>
      {(reader.error || hint || error) && (
        <p role="alert" className={`mt-2 text-xs ${reader.error || error ? "text-warn" : "text-ink-2"}`}>
          {reader.error ?? hint ?? error}
        </p>
      )}
      {isPaused(state) && <p className="mt-1.5 text-xs text-ink-3">{state.step === "checkpoint1" ? "Questions change nothing. Corrections you type are saved in the decision log." : "Questions change nothing. Use the card above to approve or edit."}</p>}
    </form>
  );
}

export function Workspace({ id }: { id: string }) {
  const { state, missing, dispatch, loadedCount } = useFlow(id);
  const [prefs] = usePrefs();
  /** null = automatic: the panel opens by itself when the brief is ready. */
  const [open, setOpen] = useState<boolean | null>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const split = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<"chat" | "results">("chat");
  const [pickedRight, setRight] = useState<"results" | "brief" | "log" | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const talk = useSmallTalk();
  const attachRef = useRef<((f: File) => void) | null>(null);
  const convo = useConversation(state, dispatch, talk);
  const drop = useFileDrop((f) => attachRef.current?.(f), convo.busy);

  // The width is read after mount, so the server and the browser draw the same first page.
  useEffect(() => {
    const t = setTimeout(() => setWidth(loadWidth()), 0);
    return () => clearTimeout(t);
  }, []);

  // The first message typed on the home page. It is sent once.
  const firstSent = useRef(false);
  const [restore, setRestore] = useState<Queued | null>(null);
  const sendRef = useRef(convo.send);
  useEffect(() => {
    sendRef.current = convo.send;
  });
  const ready = !!state;
  useEffect(() => {
    if (!ready) return;
    const q = peekFirst(id);
    if (!q || firstSent.current) return;
    firstSent.current = true;
    void sendRef.current(q.text, q.file).then((ok) => {
      dropFirst(id);
      if (!ok) setRestore(q); // the AI was busy or you left: the text goes back into the box
    });
  }, [ready, id]);

  const count = state?.messages.length ?? 0;
  useEffect(() => {
    // Tall cards open at their top. After approval the chat stops at the opinion and the chart, so they are not scrolled past.
    const msgs = state?.messages ?? [];
    const newest = msgs[msgs.length - 1];
    const target = newest?.card === "terms" ? newest : newest?.card === "priorities" ? (msgs.find((m) => m.card === "verdict") ?? msgs.find((m) => m.card === "payout")) : undefined;
    const el = target && !talk.question && !convo.reading ? visibleById(`msg-${target.id}`) : null;
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, state?.step, talk.partial, talk.question, convo.reading]);

  if (missing)
    return (
      <PageShell>
        <AppHeader />
        <main className="mx-auto max-w-md flex-1 space-y-3 p-8 text-center">
          <h1 className="text-lg font-semibold">{missing === "offline" ? "We could not load this offer right now" : "We could not find this offer"}</h1>
          <p className="text-sm text-ink-2">{missing === "offline" ? "Your offer is safe. Check your connection, then try again." : "It may be saved in another browser or account, or removed. If you saved it to your account, sign in first."}</p>
          {missing === "offline" ? <Button variant="primary" onClick={() => window.location.reload()}>Try again</Button> : <PrimaryLink href="/">Start a new offer</PrimaryLink>}
        </main>
      </PageShell>
    );
  if (!state) return <PageShell><AppHeader /></PageShell>;

  const right = pickedRight ?? (state.done ? "brief" : "results");
  // The chart appears in the chat. The side panel holds the full results, the brief and the decision log.
  const hasOutput = !!state.terms || state.done;
  const panelOpen = hasOutput && (open ?? state.done);
  const last = state.messages[state.messages.length - 1];
  const view = hasOutput ? side : "chat";
  const showRight = (t: "results" | "brief" | "log") => {
    setOpen(true);
    setRight(t);
    setSide("results");
  };
  const logCount = state.checkpoints.terms.edits.length + state.checkpoints.priorities.edits.length;

  return (
    <PageShell className="ol-app h-dvh flex-none overflow-hidden" footer={false}>
      <AppHeader>
        {hasOutput && <button type="button" className={`${pillBtn} max-md:hidden border-transparent text-ink-2 hover:bg-surface/70 hover:text-ink`} onClick={() => showRight("log")}>
          Decision log
          {logCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[11px] font-semibold leading-5 text-canvas">{logCount}</span>}
        </button>}
      </AppHeader>

      <div role="tablist" aria-label="View" hidden={!hasOutput} className={`relative border-b border-line md:hidden ${hasOutput ? "flex" : ""}`}>
        <span aria-hidden className="absolute bottom-0 left-0 h-0.5 w-1/2 bg-[var(--ol-gold,#C9A24A)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" style={{ transform: view === "results" ? "translateX(100%)" : "none" }} />
        {(["chat", "results"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={view === t} onClick={() => setSide(t)} className={`flex-1 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)] ${view === t ? "text-ink" : "text-ink-3"}`}>
            {t === "chat" ? "Chat" : "Results"}
          </button>
        ))}
      </div>

      <div ref={split} style={{ ["--ol-panel" as string]: `${width}%` }} className={`relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] ${panelOpen ? "ol-split" : ""}`}>
        <section aria-label="Chat" {...drop.props} className={`relative min-h-0 flex-col md:flex ${panelOpen ? "" : "md:mx-auto md:w-full md:max-w-3xl"} ${view === "chat" ? "flex" : "hidden"}`}>
          {drop.over && <div aria-hidden className="pointer-events-none absolute inset-2 z-10 grid place-items-center rounded-3xl border-2 border-dashed border-[var(--ol-gold,#C9A24A)] bg-surface/90 text-sm font-medium text-ink">Drop a file to attach it</div>}
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
            <Disclaimer />
            {state.messages.map((m, i) => (
              <div key={m.id} id={`msg-${m.id}`} className="scroll-mt-3">
              <MessageBubble message={m} stream={i >= loadedCount && m.role === "assistant" && (!m.chat || !!m.byCode)} startOpen={prefs.length === "detailed"}>
                {m.card === "terms" && <TermsCard state={state} dispatch={dispatch} />}
                {m.card === "priorities" && <PrioritiesCard state={state} dispatch={dispatch} />}
                {m.card === "verdict" && <VerdictCard state={state} />}
                {m.card === "payout" && <PayoutInline state={state} onOpen={() => showRight("results")} />}
                {m.card === "exports" && <ExportsCard state={state} onView={() => showRight("brief")} />}
              </MessageBubble>
              </div>
            ))}
            {!convo.busy && state.step === "input" && last?.replies?.length ? (
              <div role="group" aria-label="Quick answers" className="ol-enter flex flex-wrap gap-2">
                {last.replies.map((r) => (
                  <button key={r} type="button" className="ol-reply" onClick={() => void convo.send(r)}>
                    {r}
                  </button>
                ))}
              </div>
            ) : null}
            {convo.busy && <MessageBubble message={{ id: "pq", role: "user", text: talk.question ?? convo.reading ?? "", at: "" }} stream={false} startOpen={false} />}
            {convo.busy &&
              (talk.partial ? (
                <MessageBubble message={{ id: "pa", role: "assistant", text: talk.partial, at: "" }} stream={false} startOpen={false} />
              ) : (
                <TypingBubble label={convo.reading ? "Reading the details" : "Thinking"} />
              ))}
            <div ref={end} />
          </div>
          <Composer key={restore ? "restored" : "new"} initial={restore} state={state} convo={convo} error={talk.error} attachRef={attachRef} />
          <StatusBar state={state} />
        </section>

        {panelOpen && <SplitHandle box={split} width={width} onWidth={setWidth} />}
        {hasOutput && !panelOpen && (
          <button type="button" onClick={() => setOpen(true)} className="ol-panel-in absolute right-0 top-3 z-20 hidden items-center gap-2 rounded-l-full border border-r-0 border-line bg-surface py-2.5 pl-4 pr-3 text-sm font-medium text-ink shadow-float focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)] md:flex">
            <span aria-hidden>‹</span> Details
          </button>
        )}
        {hasOutput && <section aria-label="Results" className={`ol-panel-in min-h-0 flex-col bg-surface/70 ${panelOpen ? "md:flex" : "md:hidden"} ${view === "results" ? "flex" : "hidden"}`}>
          <div role="tablist" aria-label="Results panel" className="flex gap-4 border-b border-line px-4 pt-2">
            {(state.done ? (["results", "brief", "log"] as const) : (["results", "log"] as const)).map((t) => (
              <button key={t} role="tab" aria-selected={right === t} onClick={() => setRight(t)} className={`border-b-2 pb-3 pt-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)] ${right === t ? "border-[var(--ol-gold,#C9A24A)] text-ink" : "border-transparent text-ink-3 hover:text-ink"}`}>
                {t === "results" ? "Results" : t === "brief" ? "Brief" : "Decision log"} {t === "log" && logCount > 0 && <Tag>{logCount}</Tag>}
              </button>
            ))}
            <button type="button" onClick={() => setOpen(false)} className="ml-auto mb-2 hidden self-center rounded-full px-3 py-1 text-sm font-medium text-ink-3 hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)] md:block">
              Hide <span aria-hidden>›</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">{right === "results" ? <ChartsSlot state={state} /> : right === "brief" ? <BriefView state={state} /> : <DecisionLog state={state} />}</div>
        </section>}
      </div>
      <div className="max-md:hidden"><AppFooter compact /></div>
    </PageShell>
  );
}
