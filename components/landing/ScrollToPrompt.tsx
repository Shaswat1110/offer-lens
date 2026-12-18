"use client";
import type { ReactNode } from "react";

/** Scrolls to the prompt box and focuses it. The one primary button of the closing section. */
export function ScrollToPrompt({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => {
        const box = document.getElementById("offer-text");
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById("prompt")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        window.setTimeout(() => box?.focus({ preventScroll: true }), reduce ? 0 : 500);
      }}
      className="btn-fx inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-7 text-base font-medium text-white outline-none hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      {children}
      <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 16V4M5 9l5-5 5 5" /></svg>
    </button>
  );
}
