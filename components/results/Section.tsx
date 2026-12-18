import type { ReactNode } from "react";
import "../../app/app-theme.css";

/** Quiet text-link style, shared by result components. */
export const linkBtn =
  "rounded-md text-sm font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)] disabled:text-ink-3";

/** The one filled button style. Use once per screen. */
export const primaryBtn =
  "ol-primary inline-flex h-11 items-center justify-center px-6 text-[15px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)] disabled:cursor-not-allowed";

export function Card({ title, children, aside }: { title?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="ol-card p-5 sm:p-7">
      {(title || aside) && (
        <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {title && <h2 className="font-serif text-xl font-normal tracking-tight text-ink">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
