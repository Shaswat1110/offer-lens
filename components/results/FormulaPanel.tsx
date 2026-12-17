"use client";

import { useState } from "react";
import type { PayoutResult } from "@/lib/types";
import { formatUsd } from "@/lib/exports/format";
import { linkBtn } from "./Section";

/** "Show formula": every row's formula string plus the assumptions. Hidden until asked. */
export function FormulaPanel({ result, label = "Show formula" }: { result: PayoutResult; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className={linkBtn} aria-expanded={open} aria-controls="formula-body" onClick={() => setOpen((o) => !o)}>
        {open ? "Hide formula" : label}
      </button>
      <div
        id="formula-body"
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        inert={!open}
      >
        <div className="overflow-hidden">
          <dl className="mt-3 space-y-2 text-sm">
            {result.rows.map((r) => (
              <div key={r.exit} className="rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-900">
                <dt className="font-medium">Sale at {formatUsd(r.exit)}</dt>
                <dd className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                  {r.formula} = {formatUsd(r.founderPayout)} to the founder
                </dd>
              </div>
            ))}
          </dl>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-zinc-500">
            {result.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
