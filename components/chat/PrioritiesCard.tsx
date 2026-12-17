"use client";
import { useState } from "react";
import { formatMoney } from "@/lib/flow/fields";
import type { Ask, FlowState, PriorityKey } from "@/lib/flow/types";
import type { FlowAction } from "./useFlow";
import { CheckpointCard } from "@/components/ui/checkpoint-card";
import { Button, Tag, inputClass } from "./ui";

const LABEL: Record<PriorityKey, { name: string; hint: string }> = {
  control: { name: "Control", hint: "Board seats, veto rights, who decides" },
  downside: { name: "Downside protection", hint: "Liquidation preference, anti-dilution" },
  upside: { name: "Upside", hint: "Valuation, option pool, what you keep at a big exit" },
};
const TONE = { "must-have": "warn", "nice-to-have": "info", "can-give-up": "neutral" } as const;

function AskRow({ ask, waiting, dispatch }: { ask: Ask; waiting: boolean; dispatch: (a: FlowAction) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(ask.text);
  const exits = Object.keys(ask.founderGainAtExit).map(Number).sort((a, b) => a - b);
  const mid = exits[Math.floor(exits.length / 2)];
  return (
    <li className={`space-y-2 py-3 ${ask.status === "dropped" ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-ink">{ask.term}</span>
        <Tag tone={TONE[ask.verdict]}>{ask.verdict}</Tag>
        <Tag tone={ask.status === "accepted" || ask.status === "edited" ? "good" : "neutral"}>{ask.status}</Tag>
      </div>
      {editing ? (
        <div className="flex gap-2">
          <input aria-label={`Edit ask: ${ask.term}`} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (dispatch({ type: "EDIT_ASK", id: ask.id, text }), setEditing(false))} />
          <Button onClick={() => (dispatch({ type: "EDIT_ASK", id: ask.id, text }), setEditing(false))}>Save</Button>
        </div>
      ) : (
        <p className="text-sm text-ink-2">{ask.text}</p>
      )}
      {mid !== undefined && ask.founderGainAtExit[mid] > 0 && <p className="text-xs text-ink-3">You would receive about {formatMoney(ask.founderGainAtExit[mid])} more if the company sells for {formatMoney(mid)}.</p>}
      {waiting && !editing && (
        <div className="flex gap-4">
          <Button onClick={() => dispatch({ type: "SET_ASK_STATUS", id: ask.id, status: "accepted" })} aria-label={`Accept ask: ${ask.term}`}>Accept</Button>
          <Button onClick={() => { setText(ask.text); setEditing(true); }} aria-label={`Edit ask: ${ask.term}`}>Edit</Button>
          <Button onClick={() => dispatch({ type: "SET_ASK_STATUS", id: ask.id, status: "dropped" })} aria-label={`Drop ask: ${ask.term}`}>Drop</Button>
        </div>
      )}
    </li>
  );
}

export function PrioritiesCard({ state, dispatch }: { state: FlowState; dispatch: (a: FlowAction) => void }) {
  const waiting = state.checkpoints.priorities.status === "waiting" && state.step === "checkpoint2";
  const order = state.priorities;
  const move = (i: number, d: -1 | 1) => {
    const next = [...order];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    dispatch({ type: "SET_PRIORITIES", order: next });
  };
  const asks = [...state.asks].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  const undecided = state.asks.filter((a) => a.status === "suggested").length;
  return (
    <CheckpointCard
      step={2}
      title="Checkpoint 2: your priorities and asks"
      status={waiting ? "waiting" : "approved"}
      footer={
        waiting ? (
          <>
            <span>
              {undecided > 0 && <Button onClick={() => state.asks.filter((a) => a.status === "suggested").forEach((a) => dispatch({ type: "SET_ASK_STATUS", id: a.id, status: "accepted" }))}>Accept all {undecided} remaining</Button>}
            </span>
            <Button
              id="approve-priorities"
              variant="primary"
              disabled={undecided > 0}
              disabledReason={undecided > 0 ? `Decide ${undecided} more ${undecided === 1 ? "ask" : "asks"} first.` : undefined}
              onClick={() => dispatch({ type: "APPROVE_PRIORITIES" })}
            >
              Approve priorities and continue
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-medium text-ink-2">What matters most? Top is most important.</p>
          <ol className="space-y-1.5">
            {order.map((k, i) => (
              <li key={k} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-soft/60 px-3 py-2">
                <span className="text-sm">
                  <span className="mr-2 font-mono text-ink-3">{i + 1}</span>
                  <span className="font-medium text-ink">{LABEL[k].name}</span>
                  <span className="ml-2 hidden text-xs text-ink-3 sm:inline">{LABEL[k].hint}</span>
                </span>
                {waiting && (
                  <span className="flex gap-3">
                    <Button disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${LABEL[k].name} up`}>Up</Button>
                    <Button disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${LABEL[k].name} down`}>Down</Button>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
        {asks.length ? (
          <ul className="divide-y divide-line">
            {asks.map((a) => (
              <AskRow key={a.id} ask={a} waiting={waiting} dispatch={dispatch} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-2">No major asks found.</p>
        )}
      </div>
    </CheckpointCard>
  );
}
