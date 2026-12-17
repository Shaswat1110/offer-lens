"use client";
import { forwardRef, useId, type ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet" | "link";
  loading?: boolean;
  /** Shown under the button when it is disabled. Always say why. */
  disabledReason?: string;
};

const base =
  "inline-flex whitespace-nowrap items-center justify-center gap-2 font-medium select-none transition-[background-color,transform,box-shadow,color] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed";

const variants = {
  primary:
    "h-11 rounded-lg px-6 text-[15px] bg-accent text-white shadow-card hover:bg-accent-hover active:bg-accent-press active:scale-[0.97] disabled:bg-line disabled:text-ink-3 disabled:shadow-none disabled:active:scale-100",
  quiet:
    "h-9 rounded-full px-3 text-sm text-ink-2 hover:bg-soft hover:text-ink active:scale-[0.97] disabled:text-ink-3/60 disabled:hover:bg-transparent",
  link: "text-sm text-accent-ink underline decoration-transparent underline-offset-4 hover:decoration-current active:opacity-70 disabled:text-ink-3 disabled:no-underline",
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", loading, disabled, disabledReason, className = "", children, ...rest },
  ref,
) {
  const reasonId = useId();
  const isDisabled = disabled || loading;
  return (
    <span className="inline-flex flex-col items-start">
      <button
        ref={ref}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-describedby={disabled && disabledReason ? reasonId : undefined}
        className={`${base} ${variants[variant]} ${className}`}
        {...rest}
      >
        {loading && (
          <svg className="spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
        {children}
      </button>
      {disabled && disabledReason && (
        <span id={reasonId} className="mt-1.5 text-xs text-ink-3">
          {disabledReason}
        </span>
      )}
    </span>
  );
});
