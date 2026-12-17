"use client";
import { useEffect, useRef, useState } from "react";
import { isPaused } from "@/lib/flow/machine";
import type { FlowState, FlowStep } from "@/lib/flow/types";
import { SaveOffersPrompt } from "@/components/auth/SaveOffersPrompt";
import { AppFooter, AppHeader, Disclaimer } from "./AppHeader";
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
  const [right, setRight] = useState<"results" | "log">("results");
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

  const showRight = (t: "results" | "log") => {
    setRight(t);
    setSide("results");
  };
  const logCount = state.checkpoints.terms.edits.length + state.checkpoints.priorities.edits.length;

  return (
    <PageShell className="h-dvh flex-none overflow-hidden" footer={false}>
      <AppHeader>
        <button type="button" className="hidden rounded-md text-sm md:inline text-ink-2 underline decoration-transparent underline-offset-4 transition-colors hover:text-ink hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" onClick={() => showRight("log")}>
          Decision log{logCount ? ` (${logCount})` : ""}
        </button>
      </AppHeader>

      <div role="tablist" aria-label="View" className="flex border-b border-line md:hidden">
        {(["chat", "results"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={side === t} onClick={() => setSide(t)} className={`flex-1 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${side === t ? "border-b-2 border-accent text-ink" : "text-ink-3"}`}>
            {t === "chat" ? "Chat" : "Results"}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-label="Chat" className={`min-h-0 flex-col md:flex md:border-r md:border-line ${side === "chat" ? "flex" : "hidden"}`}>
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
            <Disclaimer />
            {state.messages.map((m, i) => (
              <MessageBubble key={m.id} message={m} stream={i >= loadedCount && m.role === "assistant"} startOpen={prefs.length === "detailed"}>
                {m.card === "terms" && <TermsCard state={state} dispatch={dispatch} />}
                {m.card === "priorities" && <PrioritiesCard state={state} dispatch={dispatch} />}
                {m.card === "exports" && <ExportsCard state={state} />}
              </MessageBubble>
            ))}
            <div ref={end} />
          </div>
          <StatusBar state={state} />
        </section>

        <section aria-label="Results" className={`min-h-0 flex-col bg-surface md:flex ${side === "results" ? "flex" : "hidden"}`}>
          <div role="tablist" aria-label="Results panel" className="flex gap-4 border-b border-line px-4 pt-2">
            {(["results", "log"] as const).map((t) => (
              <button key={t} role="tab" aria-selected={right === t} onClick={() => setRight(t)} className={`pb-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${right === t ? "border-b-2 border-accent text-ink" : "text-ink-3"}`}>
                {t === "results" ? "Results" : "Decision log"} {t === "log" && logCount > 0 && <Tag>{logCount}</Tag>}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">{right === "results" ? <ChartsSlot state={state} /> : <DecisionLog state={state} />}</div>
        </section>
      </div>
      <AppFooter compact />
    </PageShell>
  );
}
