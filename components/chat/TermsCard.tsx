"use client";
import { useState } from "react";
import { FIELD_META, formatField, parseFieldInput, type FieldMeta } from "@/lib/flow/fields";
import { validateDraft } from "@/lib/flow/machine";
import type { FieldKey, FlowState } from "@/lib/flow/types";
import type { FlowAction } from "./useFlow";
import { Button, Card, Tag, inputClass } from "./ui";

const LOW = 0.7;

function FieldInput({ meta, value, disabled, onCommit }: { meta: FieldMeta; value: unknown; disabled: boolean; onCommit: (v: unknown) => void }) {
  const shown = formatField(meta.kind, value);
  const [text, setText] = useState(shown);
  const [error, setError] = useState<string | null>(null);
  const id = `f-${meta.key}`;
  const commit = (raw: string) => {
    const r = parseFieldInput(meta, raw);
    if (r.ok) {
      setError(null);
      onCommit(r.value);
    } else setError(r.message);
  };
  if (meta.kind === "enum" || meta.kind === "bool") {
    const options = meta.kind === "bool" ? ["Yes", "No"] : [...(meta.options ?? [])];
    return (
      <select id={id} aria-label={meta.label} disabled={disabled} className={inputClass} value={shown} onChange={(e) => commit(e.target.value)}>
        <option value="">(not set)</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div>
      <input
        id={id}
        aria-label={meta.label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        disabled={disabled}
        className={inputClass}
        value={text}
        placeholder="not found"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => commit(text)}
        onKeyDown={(e) => e.key === "Enter" && commit(text)}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function TermsCard({ state, dispatch }: { state: FlowState; dispatch: (a: FlowAction) => void }) {
  const waiting = state.checkpoints.terms.status === "waiting" && state.step === "checkpoint1";
  const ex = state.extraction;
  if (!ex) return null;
  const check = validateDraft(state.draft);
  return (
    <Card label="Checkpoint 1: confirm the terms" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-zinc-900">Checkpoint 1: confirm the terms</h3>
        <div className="flex gap-2">
          {ex.source === "saved" && <Tag tone="info">Saved result, not a live AI call</Tag>}
          {!waiting && <Tag tone="good">Approved</Tag>}
        </div>
      </div>
      <ul className="divide-y divide-zinc-100">
        {FIELD_META.map((meta) => {
          const f = ex.fields[meta.key as FieldKey];
          const value = state.draft[meta.key as FieldKey] ?? null;
          const unsure = f.value === null || f.confidence < LOW;
          const edited = JSON.stringify(value) !== JSON.stringify(f.value);
          return (
            <li key={meta.key} className={`grid gap-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] ${unsure ? "-mx-2 rounded-md bg-amber-50 px-2" : ""}`}>
              <div className="space-y-1">
                <label htmlFor={`f-${meta.key}`} className="text-xs font-medium text-zinc-600">
                  {meta.label}
                </label>
                <FieldInput key={formatField(meta.kind, value)} meta={meta} value={value} disabled={!waiting} onCommit={(v) => dispatch({ type: "EDIT_FIELD", key: meta.key, to: v })} />
                <div className="flex flex-wrap items-center gap-2">
                  {unsure && <Tag tone="warn">{f.value === null ? "Not found" : `Check this (${Math.round(f.confidence * 100)}% sure)`}</Tag>}
                  {edited && <Tag tone="info">Edited (was {formatField(meta.kind, f.value) || "not found"})</Tag>}
                </div>
                {unsure && f.note && <p className="text-xs text-amber-900">{f.note}</p>}
              </div>
              <blockquote className="border-l-2 border-zinc-200 pl-3 text-xs leading-5 text-zinc-600">{f.quote ?? <span className="text-zinc-400">No sentence found in the document.</span>}</blockquote>
            </li>
          );
        })}
      </ul>
      {waiting && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-zinc-500">The chat is paused. It continues only after you approve.</p>
          <Button
            id="approve-terms"
            variant="primary"
            disabled={!check.ok}
            disabledReason={check.ok ? undefined : check.problems.join(" ")}
            onClick={() => dispatch({ type: "APPROVE_TERMS" })}
          >
            Approve terms and continue
          </Button>
        </div>
      )}
    </Card>
  );
}
