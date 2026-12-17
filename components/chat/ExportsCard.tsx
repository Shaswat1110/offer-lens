"use client";
import type { FlowState } from "@/lib/flow/types";
import { downloadBrief } from "./BriefView";
import { Button, Card, QuietLink } from "./ui";

/** Chat card shown at the end. The brief itself is in the results panel; downloading is optional. */
export function ExportsCard({ state, onView }: { state: FlowState; onView?: () => void }) {
  return (
    <Card label="Brief ready" className="flex flex-wrap items-center justify-between gap-3 shadow-float">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-lg bg-sage-soft text-sage-ink" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 2.5h7l3 3v12H5z" /><path d="M12 2.5v3h3M7.5 10h5M7.5 13h5" /></svg>
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">Your brief is ready</p>
          <p className="text-xs text-ink-3">It is open in the panel. Downloading is optional.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <QuietLink href="/">Start a new offer</QuietLink>
        <Button onClick={onView} className="md:hidden">View brief</Button>
        <Button onClick={() => downloadBrief(state)}>Download .md</Button>
      </div>
    </Card>
  );
}
