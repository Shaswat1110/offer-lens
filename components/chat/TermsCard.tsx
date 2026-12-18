"use client";
import { useState } from "react";
import { FIELD_META, formatField, parseFieldInput, type FieldMeta } from "@/lib/flow/fields";
import { validateDraft } from "@/lib/flow/machine";
import type { FieldKey, FlowState } from "@/lib/flow/types";
import { sameValue } from "@/lib/same-value";
import { visibleById } from "@/lib/visibleById";
import type { FlowAction } from "./useFlow";
import { CheckpointCard } from "@/components/ui/checkpoint-card";
import { DatePicker } from "@/components/ui/date-picker";
import { Button, Tag, inputClass as baseInput } from "./ui";

const inputClass = `${baseInput} ol-field`;

const LOW = 0.7;

function FieldEditor({ meta, value, disabled, onCommit, onCancel }: { meta: FieldMeta; value: unknown; disabled: boolean; onCommit: (v: unknown) => void; onCancel?: () => void }) {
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
  if (meta.kind === "date")
    return (
      <div>
        <DatePicker id={id} label={meta.label} value={shown} disabled={disabled} invalid={!!error} describedBy={error ? `${id}-err` : undefined} inputClass={inputClass} onChange={commit} />
        {error && (
          <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-bad">
            {error}
          </p>
        )}
      </div>
    );
  if (meta.kind === "board") {
    const cur = text.split("/").map((x) => x.trim());
    const names = ["Founders", "Investors", "Independent"];
    const set = (i: number, v: string) => {
      const next = [cur[0] ?? "", cur[1] ?? "", cur[2] ?? ""];
      next[i] = v.replace(/\D/g, "").slice(0, 2);
      setText(next.join(" / "));
    };
    // Saved when you leave the three boxes or press Enter, so you can fill them in any order. A box left empty counts as 0.
    const save = () => {
      if (cur.some((x) => x)) commit([0, 1, 2].map((i) => cur[i] || "0").join(" / "));
      else if (shown) commit("");
    };
    return (
      <div>
        <div
          className="grid grid-cols-3 gap-2"
          role="group"
          aria-label={meta.label}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) save();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            } else if (e.key === "Escape" && onCancel) {
              e.stopPropagation();
              onCancel();
            }
          }}
        >
          {names.map((n, i) => (
            <label key={n} className="block text-[11px] font-medium text-ink-3">
              {n}
              <input id={i === 0 ? id : undefined} inputMode="numeric" autoComplete="off" disabled={disabled} value={cur[i] ?? ""} onChange={(e) => set(i, e.target.value)} placeholder="0" className={`${inputClass} mt-0.5 text-center`} />
            </label>
          ))}
        </div>
        {error && (
          <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-bad">
            {error}
          </p>
        )}
      </div>
    );
  }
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
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        disabled={disabled}
        className={inputClass}
        value={text}
        placeholder="not found"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => commit(text)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit(text);
          else if (e.key === "Escape" && onCancel) {
            e.stopPropagation();
            onCancel();
          }
        }}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

/** Shows the value as plain text with a pencil. The edit box only opens when you click, or when the value is missing. */
function FieldInput(props: { meta: FieldMeta; value: unknown; disabled: boolean; onCommit: (v: unknown) => void }) {
  const shown = formatField(props.meta.kind, props.value);
  const [editing, setEditing] = useState(shown === "");
  const id = `f-${props.meta.key}`;
  // Closing the editor removes the focused input, so put focus back on the value button.
  const close = () => {
    setEditing(false);
    // Only when focus was lost with the input. If the user tabbed to another control, leave focus there.
    setTimeout(() => {
      const a = document.activeElement;
      if (!a || a === document.body || a.id === id) visibleById(id)?.focus();
    }, 0);
  };
  if (props.disabled || !editing)
    return (
      <button
        type="button"
        id={id}
        disabled={props.disabled}
        aria-label={`${props.meta.label}: ${shown || "not set"}. Edit`}
        onClick={() => {
          setEditing(true);
          setTimeout(() => visibleById(id)?.focus(), 0);
        }}
        className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl border border-transparent bg-soft/70 px-3 py-1.5 text-left transition-[background-color,border-color] duration-150 hover:border-line-strong hover:bg-soft disabled:cursor-default disabled:hover:border-transparent focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]"
      >
        <span className="truncate text-sm font-semibold text-ink">{shown || "not set"}</span>
        {!props.disabled && (
          <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3 transition-colors group-hover:text-ink"><path d="M11 2.5 13.5 5 5.5 13l-3 .5.5-3z" /></svg>
        )}
      </button>
    );
  return (
    <FieldEditor
      {...props}
      onCommit={(v) => {
        props.onCommit(v);
        close();
      }}
      onCancel={shown === "" ? undefined : close}
    />
  );
}

export function TermsCard({ state, dispatch }: { state: FlowState; dispatch: (a: FlowAction) => void }) {
  const waiting = state.checkpoints.terms.status === "waiting" && state.step === "checkpoint1";
  const ex = state.extraction;
  if (!ex) return null;
  const check = validateDraft(state.draft);
  const firstBad = check.ok ? null : FIELD_META.find((m) => check.problems.some((p) => p.startsWith(m.label)));
  return (
    <CheckpointCard
      step={1}
      title="Checkpoint 1: confirm the terms"
      status={waiting ? "waiting" : "approved"}
      footer={
        waiting ? (
          <>
            <p className="text-xs text-ink-3">The chat is paused. It continues only after you approve.</p>
            <Button
              id="approve-terms"
              variant="primary"
              disabled={!check.ok}
              disabledReason={check.ok ? undefined : check.problems.join(" ")}
              onClick={() => dispatch({ type: "APPROVE_TERMS" })}
            >
              Approve terms and continue
            </Button>
            {!check.ok && firstBad && (
              <Button
                className="ol-ghost"
                onClick={() => {
                  const el = visibleById(`f-${firstBad.key}`);
                  el?.scrollIntoView({ block: "center", behavior: "smooth" });
                  if (el instanceof HTMLButtonElement) el.click();
                  else el?.focus();
                }}
              >
                Go to {firstBad.label.toLowerCase()}
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      {ex.source === "saved" && (
        <div className="mb-2"><Tag tone="info">Saved result, not a live AI call</Tag></div>
      )}
      <ul className="divide-y divide-line">
        {FIELD_META.filter((m) => m.key !== "capMultiple" || state.draft.participation === "capped" || (state.draft.capMultiple ?? null) !== null).map((meta) => {
          const f = ex.fields[meta.key as FieldKey];
          const value = state.draft[meta.key as FieldKey] ?? null;
          const unsure = f.value === null || f.confidence < LOW;
          const edited = !sameValue(value, f.value);
          return (
            <li key={meta.key} className={`grid grid-cols-[minmax(0,1fr)] gap-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] ${unsure ? "ol-row-low -mx-3 px-3" : ""}`}>
              <div className="space-y-1">
                <label htmlFor={`f-${meta.key}`} className="text-xs font-medium text-ink-2">
                  {meta.label}
                </label>
                <FieldInput key={formatField(meta.kind, value)} meta={meta} value={value} disabled={!waiting} onCommit={(v) => dispatch({ type: "EDIT_FIELD", key: meta.key, to: v })} />
                <div className="flex flex-wrap items-center gap-2">
                  {unsure && <Tag tone="warn">{f.value === null ? (state.inputKind === "chat" ? "Not given" : "Not found") : `Check this (${Math.round(f.confidence * 100)}% sure)`}</Tag>}
                  {edited && <Tag tone="info">Edited (was {formatField(meta.kind, f.value) || "not found"})</Tag>}
                </div>
                {unsure && f.note && <p className="text-xs text-warn">{f.note}</p>}
              </div>
              <blockquote className="ol-quote text-[13px] leading-5 !text-ink-3">{f.quote ? <>&ldquo;{f.quote}&rdquo;</> : <span>{state.inputKind === "chat" ? "You did not mention this." : "No sentence found in the document."}</span>}</blockquote>
            </li>
          );
        })}
      </ul>
    </CheckpointCard>
  );
}
