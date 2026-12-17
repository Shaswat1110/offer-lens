"use client";
import { usePrefs } from "./usePrefs";

type Opt<T extends string> = { value: T; label: string };

/** Two-option switch. The dark thumb slides from one side to the other. */
function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [Opt<T>, Opt<T>]; onChange: (v: T) => void }) {
  const second = value === options[1].value;
  return (
    <div role="group" aria-label={label} className="relative grid grid-cols-2 rounded-lg border border-line-strong bg-surface/70 p-0.5 backdrop-blur">
      <span aria-hidden className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-ink shadow-card transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" style={{ transform: second ? "translateX(100%)" : "none" }} />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative z-10 h-8 min-w-20 rounded-md px-3 text-xs font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${value === o.value ? "text-canvas" : "text-ink-2 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PreferenceChips() {
  const [p, set] = usePrefs();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3" role="group" aria-label="Answer style">
      <Segmented label="Length" value={p.length} options={[{ value: "short", label: "Short" }, { value: "detailed", label: "Detailed" }]} onChange={(length) => set({ length })} />
      <Segmented label="Tone" value={p.tone} options={[{ value: "plain", label: "Plain" }, { value: "formal", label: "Formal" }]} onChange={(tone) => set({ tone })} />
    </div>
  );
}
