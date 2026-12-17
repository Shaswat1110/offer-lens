"use client";
// All visual styling for the chat shell lives in this file (plus motion.css).
// To restyle after the design pick, change the class strings here.
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet";
  loading?: boolean;
  /** Shown under the button and wired to aria-describedby when the button is disabled. */
  disabledReason?: string;
};

export function Button({ variant = "quiet", loading, disabledReason, disabled, className = "", children, ...rest }: ButtonProps) {
  const off = disabled || loading;
  const base = `inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition active:scale-[0.98] disabled:cursor-not-allowed ${focus}`;
  const look =
    variant === "primary"
      ? "bg-indigo-600 px-4 py-2.5 text-white shadow-sm hover:bg-indigo-500 disabled:bg-zinc-300 disabled:text-zinc-500 disabled:shadow-none"
      : "px-1 py-0.5 text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline disabled:text-zinc-400 disabled:no-underline";
  const reasonId = disabledReason && off ? `${rest.id ?? "btn"}-reason` : undefined;
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button {...rest} disabled={off} aria-busy={loading || undefined} aria-describedby={reasonId} className={`${base} ${look} ${className}`}>
        {loading && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
        {children}
      </button>
      {reasonId && !loading && (
        <span id={reasonId} className="text-xs text-zinc-500">
          {disabledReason}
        </span>
      )}
    </span>
  );
}

/** A link that looks like the primary button (for navigation that is the screen's main action). */
export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={`inline-flex items-center rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.98] ${focus}`}>
      {children}
    </Link>
  );
}

export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={`rounded text-sm text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline ${focus}`}>
      {children}
    </Link>
  );
}

export function Card({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label} className={`ol-enter rounded-xl border border-zinc-200 bg-white p-4 shadow-sm ${className}`}>
      {children}
    </section>
  );
}

const tagTone = {
  neutral: "bg-zinc-100 text-zinc-700",
  warn: "bg-amber-100 text-amber-900",
  good: "bg-emerald-100 text-emerald-800",
  info: "bg-indigo-100 text-indigo-800",
} as const;

export function Tag({ tone = "neutral", children }: { tone?: keyof typeof tagTone; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${tagTone[tone]}`}>{children}</span>;
}

/** Toggle chip (a button with aria-pressed). */
export function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${focus} ${
        pressed ? "border-indigo-600 bg-indigo-50 text-indigo-800" : "border-zinc-300 text-zinc-600 hover:border-zinc-400"
      }`}
    >
      {children}
    </button>
  );
}

/** Small "Expand", "Show sources" style toggle. */
export function Toggle({ open, onClick, children, controls }: { open: boolean; onClick: () => void; children: ReactNode; controls?: string }) {
  return (
    <button type="button" aria-expanded={open} aria-controls={controls} onClick={onClick} className={`rounded text-xs text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline ${focus}`}>
      {children}
    </button>
  );
}

export const inputClass = `w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 ${focus}`;

/** Page wrapper. Forces a light surface so the chat shell is readable whatever the global theme does. */
export function PageShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex min-h-dvh flex-1 flex-col bg-zinc-50 text-zinc-900 ${className}`}>{children}</div>;
}
