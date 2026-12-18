"use client";
import { useId, useState } from "react";

export type FaqItem = { q: string; a: string };

/** Accessible accordion: real buttons with aria-expanded, panels labelled by their button. Enter and Space work. */
export function Faq({ items }: { items: FaqItem[] }) {
  const base = useId();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ul className="space-y-3">
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <li key={it.q} className="glass rounded-2xl px-5">
            <h3>
              <button
                type="button"
                id={`${base}-b${i}`}
                aria-expanded={isOpen}
                aria-controls={`${base}-p${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-6 rounded-xl py-4 text-left text-lg font-medium text-ink outline-none transition-colors hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-md:min-h-11"
              >
                <span>{it.q}</span>
                <svg aria-hidden viewBox="0 0 24 24" className="faq-plus size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
              </button>
            </h3>
            <div id={`${base}-p${i}`} role="region" aria-labelledby={`${base}-b${i}`} data-open={isOpen} className="faq-panel">
              <div>
                <p className="max-w-2xl pb-5 pr-10 text-base leading-relaxed text-ink-2">{it.a}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
