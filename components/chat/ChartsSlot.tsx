"use client";
import { useState } from "react";
import { formatMoney } from "@/lib/flow/fields";
import type { FlowState } from "@/lib/flow/types";
import { Toggle } from "./ui";

/**
 * SLOT for the charts session. Replace this component's body with the real payout chart,
 * compare view and negotiation page. It receives the whole flow state (terms, payout, compare, levers).
 * Placeholder: a plain table.
 */
export function ChartsSlot({ state }: { state: FlowState }) {
  const [formula, setFormula] = useState(false);
  if (!state.payout) {
    return (
      <p className="text-sm text-zinc-500">
        {state.step === "checkpoint1" ? "Results appear here after you approve the terms." : "Results appear here once an offer is read."}
      </p>
    );
  }
  const p = state.payout;
  return (
    <div className="ol-enter space-y-3">
      <h3 className="text-sm font-semibold text-zinc-900">What you receive at each sale price</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-zinc-500">
            <tr>
              <th className="py-1 pr-3 font-medium">Sale price</th>
              <th className="py-1 pr-3 font-medium">Investor</th>
              <th className="py-1 pr-3 font-medium">You and others</th>
              <th className="py-1 font-medium">Share</th>
            </tr>
          </thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.exit} className="border-t border-zinc-100">
                <td className="py-1.5 pr-3">{formatMoney(r.exit)}</td>
                <td className="py-1.5 pr-3">{formatMoney(r.investorPayout)}</td>
                <td className="py-1.5 pr-3">{formatMoney(r.founderPayout)}</td>
                <td className="py-1.5">{(r.founderPct * 100).toFixed(0)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Toggle open={formula} onClick={() => setFormula((v) => !v)}>{formula ? "Hide formula" : "Show formula"}</Toggle>
      {formula && (
        <ul className="ol-enter space-y-1 rounded-md bg-zinc-50 p-3 font-mono text-xs text-zinc-700">
          {p.rows.map((r) => (
            <li key={r.exit}>{formatMoney(r.exit)}: {r.formula}</li>
          ))}
        </ul>
      )}
      <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">
        {p.assumptions.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
      {state.compare && <p className="text-sm text-zinc-700">{state.compare.note}</p>}
    </div>
  );
}
