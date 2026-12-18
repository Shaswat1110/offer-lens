import Link from "next/link";
import type { ReactNode } from "react";
import { AccountMenuLink, pillBtn } from "@/components/auth/AccountMenuLink";
import { GlassHeader } from "./GlassHeader";
import { SiteNav } from "@/components/landing/SiteNav";

/** Offer Lens mark: two offers (two circles) and the lens where they overlap, in navy and gold. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className={className} fill="none">
      <rect width="32" height="32" rx="9" fill="#0f1e2e" />
      <circle cx="12.2" cy="16" r="7.2" stroke="#fcfaf5" strokeWidth="1.9" />
      <circle cx="19.8" cy="16" r="7.2" stroke="#fcfaf5" strokeWidth="1.9" />
      <path d="M16 9.6a7.2 7.2 0 0 1 0 12.8 7.2 7.2 0 0 1 0-12.8z" fill="#e8a826" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5 rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <LogoMark className="size-8 transition-transform duration-300 group-hover:scale-110" />
      <span className="flex items-baseline gap-1 leading-none">
        <span className="font-serif text-[26px] tracking-[-0.01em] text-ink">Offer</span>
        <span className="font-serif text-[26px] italic text-accent-ink">Lens</span>
      </span>
    </Link>
  );
}

export function AppHeader({ children, overlay }: { children?: ReactNode; overlay?: boolean }) {
  return (
    <GlassHeader overlay={overlay}>
      <header className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-2 sm:gap-3">
          {children}
          <SiteNav />
          <Link href="/history" className={`max-md:hidden ${pillBtn} border-transparent text-ink-2 hover:bg-surface/70 hover:text-ink`}>
            History
          </Link>
          <AccountMenuLink />
        </nav>
      </header>
    </GlassHeader>
  );
}

/** Privacy notice shown in the chat. The legal line itself is in the footer of every page. */
export function Disclaimer() {
  return (
    <aside aria-label="Privacy" className="rounded-2xl border border-line bg-surface/80 text-xs leading-5 text-ink-2 shadow-card">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-2.5 px-3.5 py-2.5 [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-accent">
          <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 text-sage" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2.5 4 4.8v4.7c0 3.6 2.4 6.4 6 8 3.6-1.6 6-4.4 6-8V4.8l-6-2.3z" /><path d="m7.5 10 1.8 1.8L12.7 8.3" /></svg>
          <span className="flex-1 font-medium text-ink">Your privacy: names and emails are removed before the AI sees your text.</span>
          <span className="text-ink-3 transition-transform duration-200 group-open:rotate-180">&#9662;</span>
        </summary>
        <ul className="space-y-1.5 border-t border-line px-3.5 py-3 pl-9">
          <li>Removal is rule-based and can miss a name. Use made-up or non-confidential documents.</li>
          <li>Free AI tiers may use what they receive to improve their products.</li>
          <li>Your offers stay in this browser unless you sign in. You can delete any offer from History.</li>
          <li>Nothing is ever sent to investors.</li>
        </ul>
      </details>
    </aside>
  );
}

export function AppFooter({ compact, tone = "light" }: { compact?: boolean; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <footer className={dark ? "bg-ink" : ""}>
      <div className={`mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs leading-relaxed sm:flex-row sm:px-8 sm:text-left ${compact ? "py-2" : "py-6"} ${dark ? "text-canvas/75" : "text-ink-3"}`}>
        <span>Decision support, not legal advice. Use made-up or non-confidential documents.</span>
        <a href="https://github.com/Shaswat1110/offer-lens" target="_blank" rel="noopener noreferrer" className={`rounded-full underline underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 ${dark ? "focus-visible:outline-canvas" : "focus-visible:outline-accent"} ${dark ? "decoration-canvas/40 hover:text-canvas hover:decoration-canvas" : "decoration-line-strong hover:text-ink hover:decoration-current"}`}>
          Open source on GitHub
        </a>
      </div>
    </footer>
  );
}
