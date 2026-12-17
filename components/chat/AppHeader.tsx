import Link from "next/link";
import type { ReactNode } from "react";
import { QuietLink } from "./ui";

export function AppHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
      <Link href="/" className="text-sm font-semibold tracking-tight text-zinc-900">
        Offer Lens
      </Link>
      <nav aria-label="Main" className="flex items-center gap-4">
        {children}
        <QuietLink href="/history">History</QuietLink>
      </nav>
    </header>
  );
}

export function Disclaimer() {
  return (
    <aside aria-label="Notice" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
      <p className="font-medium">Decision support, not legal advice. Use made-up or non-confidential documents.</p>
      <p>Free AI tiers may use what you send to improve their products.</p>
    </aside>
  );
}
