import { readdirSync } from "node:fs";
import { join } from "node:path";
import { AppHeader } from "@/components/chat/AppHeader";
import { PageShell } from "@/components/chat/ui";
import { HomeHero } from "@/components/chat/HomeHero";

/** Loop videos that exist in public/video (read at build time). Missing ones fall back to drawn posters. */
function videoNames(): string[] {
  try {
    const found = new Set<string>();
    for (const f of readdirSync(join(process.cwd(), "public", "video"))) {
      if (/\.mp4$/i.test(f)) found.add(f.replace(/\.mp4$/i, ""));
    }
    return [...found];
  } catch {
    return [];
  }
}

export default function Home() {
  return (
    <PageShell footer={false}>
      <AppHeader overlay />
      <HomeHero videos={videoNames()} />
    </PageShell>
  );
}
