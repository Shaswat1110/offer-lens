"use client";
import { useEffect, useRef, useState } from "react";
import { isPaused } from "@/lib/flow/machine";
import type { FlowState, FlowStep } from "@/lib/flow/types";
import { SaveOffersPrompt } from "@/components/auth/SaveOffersPrompt";
import { pillBtn } from "@/components/auth/AccountMenuLink";
import { AppFooter, AppHeader, Disclaimer } from "./AppHeader";
import { BriefView } from "./BriefView";
import { ChartsSlot } from "./ChartsSlot";
import { DecisionLog } from "./DecisionLog";
import { ExportsCard } from "./ExportsCard";
import { MessageBubble } from "./MessageBubble";
import { PrioritiesCard } from "./PrioritiesCard";
import { TermsCard } from "./TermsCard";
import { PageShell, Tag, QuietLink, PrimaryLink } from "./ui";
import { useFlow } from "./useFlow";
import { usePrefs } from "./usePrefs";
import "./motion.css";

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
          <span className="ol-dot size-1.5 rounded-full bg-accent" />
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
    <div role="status" aria-live="polite" className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 text-xs text-ink-2">
      {body}
      {state.extraction && <SaveOffersPrompt next={`/chat/${state.id}`} />}
    </div>
  );
}

export function Workspace({ id }: { id: string }) {
  const { state, missing, dispatch, loadedCount } = useFlow(id);
  const [prefs] = usePrefs();
  const [side, setSide] = useState<"chat" | "results">("chat");
  const [pickedRight, setRight] = useState<"results" | "brief" | "log" | null>(null);
  const end = useRef<HTMLDivElement>(null);

  const count = state?.messages.length ?? 0;
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count, state?.step]);

  if (missing)
    return (
      <PageShell>
        <AppHeader />
        <main className="mx-auto max-w-md flex-1 space-y-3 p-8 text-center">
          <h1 className="text-lg font-semibold">We could not find this offer</h1>
          <p className="text-sm text-ink-2">It may have been saved in another browser, or removed.</p>
          <PrimaryLink href="/">Start a new offer</PrimaryLink>
        </main>
      </PageShell>
    );
  if (!state) return <PageShell><AppHeader /></PageShell>;

  const right = pickedRight ?? (state.done ? "brief" : "results");
  const showRight = (t: "results" | "brief" | "log") => {
    setRight(t);
    setSide("results");
  };
  const logCount = state.checkpoints.terms.edits.length + state.checkpoints.priorities.edits.length;

  return (
    <PageShell className="h-dvh flex-none overflow-hidden" footer={false}>
      <AppHeader>
        <button type="button" className={`${pillBtn} max-md:hidden border-transparent text-ink-2 hover:bg-surface/70 hover:text-ink`} onClick={() => showRight("log")}>
          Decision log
          {logCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[11px] font-semibold leading-5 text-canvas">{logCount}</span>}
        </button>
      </AppHeader>

      <div role="tablist" aria-label="View" className="relative flex border-b border-line md:hidden">
        <span aria-hidden className="absolute bottom-0 left-0 h-0.5 w-1/2 bg-accent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" style={{ transform: side === "results" ? "translateX(100%)" : "none" }} />
        {(["chat", "results"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={side === t} onClick={() => setSide(t)} className={`flex-1 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${side === t ? "text-ink" : "text-ink-3"}`}>
            {t === "chat" ? "Chat" : "Results"}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-label="Chat" className={`min-h-0 flex-col md:flex md:border-r md:border-line ${side === "chat" ? "flex" : "hidden"}`}>
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
            <Disclaimer />
            {state.messages.map((m, i) => (
              <MessageBubble key={m.id} message={m} stream={i >= loadedCount && m.role === "assistant"} startOpen={prefs.length === "detailed"}>
                {m.card === "terms" && <TermsCard state={state} dispatch={dispatch} />}
                {m.card === "priorities" && <PrioritiesCard state={state} dispatch={dispatch} />}
                {m.card === "exports" && <ExportsCard state={state} onView={() => showRight("brief")} />}
              </MessageBubble>
            ))}
            <div ref={end} />
          </div>
          <StatusBar state={state} />
        </section>

        <section aria-label="Results" className={`min-h-0 flex-col bg-surface md:flex ${side === "results" ? "flex" : "hidden"}`}>
          <div role="tablist" aria-label="Results panel" className="flex gap-4 border-b border-line px-4 pt-2">
            {(state.done ? (["results", "brief", "log"] as const) : (["results", "log"] as const)).map((t) => (
              <button key={t} role="tab" aria-selected={right === t} onClick={() => setRight(t)} className={`pb-3 pt-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${right === t ? "border-b-2 border-accent text-ink" : "text-ink-3"}`}>
                {t === "results" ? "Results" : t === "brief" ? "Brief" : "Decision log"} {t === "log" && logCount > 0 && <Tag>{logCount}</Tag>}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">{right === "results" ? <ChartsSlot state={state} /> : right === "brief" ? <BriefView state={state} /> : <DecisionLog state={state} />}</div>
        </section>
      </div>
      <AppFooter compact />
    </PageShell>
  );
}
