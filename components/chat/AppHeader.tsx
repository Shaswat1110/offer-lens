import Link from "next/link";
import type { ReactNode } from "react";
import { AccountMenuLink } from "@/components/auth/AccountMenuLink";
import { QuietLink } from "./ui";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <span className="grid size-7 place-items-center rounded-lg bg-ink text-white" aria-hidden>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.8" /><path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </span>
      <span className="text-[17px] font-semibold tracking-tight text-ink">Offer Lens</span>
    </Link>
  );
}

export function AppHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
      <Logo />
      <nav aria-label="Main" className="flex items-center gap-4 sm:gap-6">
        {children}
        <QuietLink href="/history">History</QuietLink>
        <AccountMenuLink />
      </nav>
    </header>
  );
}

/** Calm privacy note shown in the chat. The legal line itself is in the footer of every page. */
export function Disclaimer() {
  return (
    <aside aria-label="Notice" className="rounded-lg border border-line bg-soft px-3.5 py-2.5 text-xs leading-5 text-ink-2">
      Free AI tiers may use what you send to improve their products. Use made-up or non-confidential documents.
    </aside>
  );
}

export function AppFooter({ compact, tone = "light" }: { compact?: boolean; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <footer className={dark ? "bg-ink" : ""}>
      <div className={`mx-auto w-full max-w-6xl px-4 text-center text-xs leading-relaxed sm:px-8 ${compact ? "py-2" : "py-6"} ${dark ? "text-canvas/70" : "text-ink-3"}`}>
        Decision support, not legal advice. Use made-up or non-confidential documents.
      </div>
    </footer>
  );
}
