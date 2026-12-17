import Link from "next/link";

export function Logo() {
  return (
    <Link href="/design-draft" className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-white" aria-hidden>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.8"/><path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
      </span>
      <span className="text-[17px] font-semibold tracking-tight text-ink">Offer Lens</span>
    </Link>
  );
}

export function Nav({ current }: { current: "home" | "workspace" }) {
  const link = "rounded-md px-1 py-0.5 text-sm outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-accent";
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
      <Logo />
      <nav aria-label="Main" className="flex items-center gap-5 text-ink-3 sm:gap-7">
        <Link href="/design-draft/workspace" className={`${link} ${current === "workspace" ? "text-ink" : ""}`}>Workspace</Link>
        <Link href="/design-draft" className={`${link} hidden sm:inline ${current === "home" ? "text-ink" : ""}`}>How it works</Link>
        <Link href="/design-draft" className={link}>Sign in</Link>
      </nav>
    </header>
  );
}

export function LegalFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-5 py-8 text-center text-xs leading-relaxed text-ink-3 sm:px-8">
      Decision support, not legal advice. Use made-up or non-confidential documents.
    </footer>
  );
}
