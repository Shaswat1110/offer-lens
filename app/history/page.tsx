import { AccountMenu } from "@/components/auth/AccountMenu";
import { StorageNote } from "@/components/auth/StorageNote";
import { SaveOffersPrompt } from "@/components/auth/SaveOffersPrompt";
import { AppHeader } from "@/components/chat/AppHeader";
import { HistoryList } from "@/components/chat/HistoryList";
import { PageShell, PrimaryLink } from "@/components/chat/ui";
import "../app-theme.css";

export const metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <PageShell className="ol-app">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-normal tracking-[-0.02em] text-ink sm:text-5xl">
              Your <span className="italic text-[var(--ol-gold-ink,#7D5F17)]">offers.</span>
            </h1>
            <p className="mt-2 max-w-md text-ink-2"><StorageNote /></p>
          </div>
          <PrimaryLink href="/">New offer</PrimaryLink>
        </div>
        <HistoryList />
        <SaveOffersPrompt next="/history" />
        <AccountMenu />
      </main>
    </PageShell>
  );
}
