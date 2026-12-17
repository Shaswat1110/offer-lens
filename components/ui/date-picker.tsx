"use client";
import { useEffect, useId, useRef, useState } from "react";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

function parse(v: string): { y: number; m: number; d: number } | null {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return r ? { y: +r[1], m: +r[2] - 1, d: +r[3] } : null;
}

type Props = { id: string; label: string; value: string; disabled?: boolean; invalid?: boolean; describedBy?: string; onChange: (iso: string) => void; inputClass: string };

/** Text box that also opens a month calendar. Typing YYYY-MM-DD still works. */
export function DatePicker({ id, label, value, disabled, invalid, describedBy, onChange, inputClass }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(value);
  const sel = parse(value);
  const today = new Date();
  const [view, setView] = useState({ y: sel?.y ?? today.getFullYear(), m: sel?.m ?? today.getMonth() });
  const box = useRef<HTMLDivElement>(null);
  const gridId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const first = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // Monday first
  const count = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(0), ...Array.from({ length: count }, (_, i) => i + 1)];
  const shift = (d: number) => setView((v) => ({ y: v.y + Math.floor((v.m + d) / 12), m: (v.m + d + 12) % 12 }));
  const pick = (d: number) => {
    const v = iso(view.y, view.m, d);
    setText(v);
    onChange(v);
    setOpen(false);
  };
  const nav = "grid size-8 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-accent";

  return (
    <div ref={box} className="relative">
      <div className="relative">
        <input
          id={id}
          aria-label={label}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          className={`${inputClass} pr-10`}
          value={text}
          placeholder="YYYY-MM-DD"
          inputMode="numeric"
          onChange={(e) => setText(e.target.value)}
          onBlur={() => text !== value && onChange(text)}
          onKeyDown={(e) => e.key === "Enter" && onChange(text)}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label="Open calendar"
          aria-expanded={open}
          aria-controls={gridId}
          onClick={() => setOpen((o) => !o)}
          className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-ink-2 transition-colors hover:bg-soft hover:text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="2" y="3" width="12" height="11" rx="2" /><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" /></svg>
        </button>
      </div>
      {open && (
        <div id={gridId} role="dialog" aria-label={`Choose ${label}`} className="ol-enter absolute bottom-full left-0 z-30 mb-2 w-[18.5rem] rounded-xl border border-line bg-surface p-3 shadow-float">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" className={nav} aria-label="Previous month" onClick={() => shift(-1)}>&lsaquo;</button>
            <div className="text-sm font-semibold text-ink" aria-live="polite">{MONTHS[view.m]} {view.y}</div>
            <button type="button" className={nav} aria-label="Next month" onClick={() => shift(1)}>&rsaquo;</button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] font-medium text-ink-3">
            {DAYS.map((d) => <span key={d} className="py-1">{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((d, i) => {
              if (!d) return <span key={`b${i}`} />;
              const isSel = sel && sel.y === view.y && sel.m === view.m && sel.d === d;
              const isToday = today.getFullYear() === view.y && today.getMonth() === view.m && today.getDate() === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => pick(d)}
                  aria-label={`${d} ${MONTHS[view.m]} ${view.y}`}
                  aria-pressed={!!isSel}
                  className={`grid h-9 place-items-center rounded-lg text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent ${isSel ? "bg-ink font-semibold text-canvas" : isToday ? "border border-accent/50 text-accent-ink hover:bg-accent-soft" : "text-ink hover:bg-soft"}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-sm">
            <button type="button" className="rounded-md text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink" onClick={() => { setView({ y: today.getFullYear(), m: today.getMonth() }); pick(today.getDate()); }}>Today</button>
            <button type="button" className="rounded-md text-ink-3 underline decoration-line-strong underline-offset-4 hover:text-ink" onClick={() => { setText(""); onChange(""); setOpen(false); }}>Clear</button>
          </div>
        </div>
      )}
    </div>
  );
}
