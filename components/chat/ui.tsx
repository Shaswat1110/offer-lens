"use client";
// All visual styling for the chat shell lives in this file (plus motion.css). Tokens: see design/DESIGN.md.
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { AppFooter } from "./AppHeader";
import { FlowLines } from "./FlowLines";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet";
  loading?: boolean;
  /** Shown under the button and wired to aria-describedby when the button is disabled. */
  disabledReason?: string;
};

export function Button({ variant = "quiet", loading, disabledReason, disabled, className = "", children, ...rest }: ButtonProps) {
  const off = disabled || loading;
  const base = `inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,color,transform,box-shadow] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed ${focus}`;
  const look =
    variant === "primary"
      ? "btn-fx h-11 rounded-lg bg-accent px-6 text-[15px] text-white shadow-card hover:bg-accent-hover active:bg-accent-press disabled:bg-line disabled:text-ink-3 disabled:shadow-none disabled:active:scale-100"
      : "rounded-md px-1 py-0.5 max-md:min-h-11 max-md:px-2 text-sm text-ink-2 underline decoration-transparent underline-offset-4 hover:text-ink hover:decoration-current disabled:text-ink-3 disabled:no-underline disabled:active:scale-100";
  const reasonId = disabledReason && off ? `${rest.id ?? "btn"}-reason` : undefined;
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button {...rest} disabled={off} aria-busy={loading || undefined} aria-describedby={reasonId} className={`${base} ${look} ${className}`}>
        {loading && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
        {children}
      </button>
      {reasonId && !loading && (
        <span id={reasonId} className="text-xs text-ink-3">
          {disabledReason}
        </span>
      )}
    </span>
  );
}

/** A link that looks like the primary button (for navigation that is the screen's main action). */
export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={`btn-fx inline-flex h-11 items-center rounded-lg bg-accent px-6 text-[15px] font-medium text-white shadow-card transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97] active:bg-accent-press ${focus}`}>
      {children}
    </Link>
  );
}

export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={`inline-flex items-center rounded-md max-md:min-h-11 text-sm text-ink-2 underline decoration-transparent underline-offset-4 transition-colors hover:text-ink hover:decoration-current ${focus}`}>
      {children}
    </Link>
  );
}

export function Card({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label} className={`ol-enter rounded-xl border border-line bg-surface p-4 shadow-card sm:p-5 ${className}`}>
      {children}
    </section>
  );
}

const tagTone = {
  neutral: "bg-soft text-ink-2 border-line",
  warn: "bg-warn-soft text-warn border-warn-line",
  good: "bg-good-soft text-good border-transparent",
  info: "bg-blue-soft text-blue-ink border-transparent",
} as const;

export function Tag({ tone = "neutral", children }: { tone?: keyof typeof tagTone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${tagTone[tone]}`}>{children}</span>;
}

/** Toggle chip (a button with aria-pressed). */
export function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 ${focus} ${
        pressed ? "border-ink bg-ink text-canvas" : "border-line-strong text-ink-2 hover:border-ink-3 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

/** Small "Expand", "Show sources" style toggle. */
export function Toggle({ open, onClick, children, controls }: { open: boolean; onClick: () => void; children: ReactNode; controls?: string }) {
  return (
    <button type="button" aria-expanded={open} aria-controls={controls} onClick={onClick} className={`rounded-md max-md:min-h-11 max-md:px-2 text-xs font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-current ${focus}`}>
      {children}
    </button>
  );
}

export const inputClass = `w-full max-md:min-h-11 rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 transition-shadow disabled:bg-soft disabled:text-ink-2 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/15`;

/** Page wrapper: canvas background and the legal footer. Pass footer={false} for the full-height chat screen. */
export function PageShell({ children, className = "", footer = true }: { children: ReactNode; className?: string; footer?: boolean }) {
  return (
    <div className={`relative isolate flex min-h-dvh flex-1 flex-col text-ink ${className}`}>
      {footer && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] overflow-hidden">
          <div className="art-contours absolute inset-0 opacity-70" />
          <div className="flow-drift absolute inset-x-[-4%] inset-y-0 text-accent/30"><FlowLines count={9} height={620} /></div>
          <div className="absolute inset-x-0 bottom-0 h-56" style={{ background: "linear-gradient(180deg, transparent, var(--canvas))" }} />
        </div>
      )}
      {children}
      {footer && <AppFooter />}
    </div>
  );
}
