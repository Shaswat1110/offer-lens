import { AppHeader } from "@/components/chat/AppHeader";
import { PageShell } from "@/components/chat/ui";
import { HomeHero } from "@/components/chat/HomeHero";

export default function Home() {
  return (
    <PageShell footer={false}>
      <AppHeader />
      <HomeHero />
    </PageShell>
  );
}
