import type { ReactNode } from "react";
import { AppHeader } from "@/components/chat/AppHeader";
import "../../app/app-theme.css";
import { PageShell as Shell, QuietLink } from "@/components/chat/ui";

/** Page frame for compare and negotiate: shared header, footer, title and a quiet sub-nav. */
export function PageShell({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <Shell className="ol-app">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <nav className="mb-3 flex gap-5" aria-label="Results pages">
          <QuietLink href="/compare">Compare</QuietLink>
          <QuietLink href="/negotiate">Negotiate</QuietLink>
        </nav>
        <h1 className="font-serif text-4xl font-normal tracking-[-0.02em] text-ink sm:text-5xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-ink-2">{intro}</p>}
        <div className="mt-8 space-y-6 [&>*]:animate-[fadeUp_.3s_ease-out_both] motion-reduce:[&>*]:animate-none">{children}</div>
      </main>
    </Shell>
  );
}
