"use client";
import { useState } from "react";
import { PayoutChart } from "@/components/results/PayoutChart";
import { PayoutTable } from "@/components/results/PayoutTable";
import type { FlowState } from "@/lib/flow/types";
import { Toggle } from "./ui";

/** "Investor" is only the default name, so an unnamed offer reads "this offer". */
export const offerName = (s: FlowState) => (s.terms && s.terms.investorName !== "Investor" ? s.terms.investorName : "this");

/** The payout chart inside the chat, under the message that explains it. Same numbers as the side panel. */
export function PayoutInline({ state, onOpen }: { state: FlowState; onOpen: () => void }) {
  const [table, setTable] = useState(false);
  if (!state.payout?.rows.length) return null;
  return (
    <div className="ol-enter space-y-2 pt-2">
      <p className="text-[13px] font-semibold text-ink">What you receive at each sale price</p>
      <PayoutChart a={{ name: offerName(state), result: state.payout }} height={250} showInvestor />
      {table && <PayoutTable result={state.payout} />}
      <div className="flex flex-wrap items-center gap-x-3">
        <Toggle open={table} onClick={() => setTable((v) => !v)}>{table ? "Hide table" : "Show table"}</Toggle>
        <button type="button" onClick={onOpen} className="inline-flex min-h-8 items-center text-xs font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-current max-md:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]">
          Open full results
        </button>
      </div>
    </div>
  );
}
