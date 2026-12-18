"use client";
import { FormulaPanel } from "@/components/results/FormulaPanel";
import { PayoutChart } from "@/components/results/PayoutChart";
import { PayoutTable } from "@/components/results/PayoutTable";
import type { FlowState } from "@/lib/flow/types";
import { Toggle } from "./ui";
import { useState } from "react";

/** Results panel: payout chart, table, formulas and the compare note. All numbers come from lib/payout. */
export function ChartsSlot({ state }: { state: FlowState }) {
  const [table, setTable] = useState(false);
  if (!state.payout) {
    return (
      <p className="text-sm text-ink-3">
        {state.step === "checkpoint1" ? "Results appear here after you approve the terms." : "Results appear here once an offer is read."}
      </p>
    );
  }
  const name = state.terms?.investorName ?? "This offer";
  return (
    <div className="ol-enter ol-card space-y-4 p-5">
      <h3 className="font-serif text-xl font-normal tracking-tight text-ink">What you receive at each sale price</h3>
      <PayoutChart a={{ name, result: state.payout }} height={260} showInvestor />
      <Toggle open={table} onClick={() => setTable((v) => !v)}>{table ? "Hide table" : "Show table"}</Toggle>
      {table && <PayoutTable result={state.payout} />}
      <FormulaPanel result={state.payout} />
      <ul className="list-disc space-y-1 pl-5 text-xs text-ink-3">
        {state.payout.assumptions.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
      {state.compare && <p className="text-sm text-ink-2">{state.compare.note}</p>}
    </div>
  );
}
