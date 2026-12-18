"use client";
import { FIELD_LABEL, FIELD_META, formatField } from "@/lib/flow/fields";
import { decisionLog } from "@/lib/flow/machine";
import type { FlowState } from "@/lib/flow/types";

function show(field: string, v: unknown): string {
  if (v === null || v === undefined) return "(none)";
  const meta = FIELD_META.find((m) => m.key === field);
  if (meta) return formatField(meta.kind, v) || "(none)";
  if (Array.isArray(v)) return v.join(", ");
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

export function DecisionLog({ state }: { state: FlowState }) {
  const log = decisionLog(state);
  if (!log.length) return <p className="text-sm text-ink-3">Nothing yet. Every edit and approval you make will be recorded here.</p>;
  return (
    <ol className="space-y-2.5">
      {log.map((e, i) => (
        <li key={i} className="ol-enter ol-card !rounded-2xl px-4 py-3 text-sm">
          <p className="font-medium text-ink">{FIELD_LABEL[e.field] ?? e.field}</p>
          <p className="text-ink-2">
            {show(e.field, e.from)} to {show(e.field, e.to)}
          </p>
          <p className="text-xs text-ink-3">
            {e.checkpoint === "terms" ? "Checkpoint 1" : "Checkpoint 2"} · <time dateTime={e.at}>{new Date(e.at).toLocaleTimeString()}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}
