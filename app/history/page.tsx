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
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-4 py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-zinc-900">Saved offers</h1>
          <PrimaryLink href="/">New offer</PrimaryLink>
        </div>
        <HistoryList />
        <SaveOffersPrompt next="/history" />
        <AccountMenu />
      </main>
    </PageShell>
  );
}
