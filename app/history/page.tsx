import { AccountMenu } from "@/components/auth/AccountMenu";
import { SaveOffersPrompt } from "@/components/auth/SaveOffersPrompt";
import { AppHeader } from "@/components/chat/AppHeader";
import { HistoryList } from "@/components/chat/HistoryList";
import { PageShell, PrimaryLink } from "@/components/chat/ui";

export const metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <PageShell>
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-0.025em] text-ink sm:text-5xl">
              Your <span className="font-serif font-normal italic text-accent-ink">offers.</span>
            </h1>
            <p className="mt-2 max-w-md text-ink-2">Every offer you analyzed is saved in this browser. Open one to pick up where you stopped.</p>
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
