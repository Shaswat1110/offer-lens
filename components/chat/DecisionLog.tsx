"use client";
import { FIELD_LABEL, FIELD_META, formatField } from "@/lib/flow/fields";
import { decisionLog } from "@/lib/flow/machine";
import type { FlowState } from "@/lib/flow/types";

function show(field: string, v: unknown): string {
  if (v === null || v === undefined) return "(none)";
  const meta = FIELD_META.find((m) => m.key === field);
  if (meta) return formatField(meta.kind, v) || "(none)";
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

export function DecisionLog({ state }: { state: FlowState }) {
  const log = decisionLog(state);
  if (!log.length) return <p className="text-sm text-zinc-500">Nothing yet. Every edit and approval you make will be recorded here.</p>;
  return (
    <ol className="space-y-3">
      {log.map((e, i) => (
        <li key={i} className="ol-enter border-l-2 border-zinc-200 pl-3 text-sm">
          <p className="font-medium text-zinc-900">{FIELD_LABEL[e.field] ?? e.field}</p>
          <p className="text-zinc-600">
            {show(e.field, e.from)} to {show(e.field, e.to)}
          </p>
          <p className="text-xs text-zinc-400">
            {e.checkpoint === "terms" ? "Checkpoint 1" : "Checkpoint 2"} · <time dateTime={e.at}>{new Date(e.at).toLocaleTimeString()}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}
