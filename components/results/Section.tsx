import type { ReactNode } from "react";

/** Quiet text-link style, shared by result components. */
export const linkBtn =
  "rounded-md text-sm font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:text-ink-3";

/** The one filled button style. Use once per screen. */
export const primaryBtn =
  "btn-fx inline-flex h-11 items-center justify-center rounded-lg bg-accent px-6 text-[15px] font-medium text-white shadow-card transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97] active:bg-accent-press focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:bg-line disabled:text-ink-3 disabled:shadow-none";

export function Card({ title, children, aside }: { title?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4 shadow-card sm:p-6">
      {(title || aside) && (
        <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {title && <h2 className="text-base font-semibold tracking-tight text-ink">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
