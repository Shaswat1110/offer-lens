import Link from "next/link";
import type { ReactNode } from "react";

/** Minimal page frame for the results pages. The design session can replace this one file. */
export function PageShell({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <nav className="mb-6 flex gap-5 text-sm text-zinc-500" aria-label="Results pages">
        <Link href="/compare" className="underline-offset-4 hover:text-zinc-950 hover:underline dark:hover:text-zinc-50">Compare</Link>
        <Link href="/negotiate" className="underline-offset-4 hover:text-zinc-950 hover:underline dark:hover:text-zinc-50">Negotiate</Link>
      </nav>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {intro && <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">{intro}</p>}
      <div className="mt-8 space-y-6 [&>*]:animate-[fadeUp_.35s_ease-out_both] motion-reduce:[&>*]:animate-none">{children}</div>
    </main>
  );
}
