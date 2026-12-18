"use client";
import { useMemo, useState } from "react";
import { downloadText } from "@/lib/exports/download";
import { buildCalendarFile, buildLawyerFile } from "@/lib/flow/exports";
import type { FlowState } from "@/lib/flow/types";
import { downloadBrief } from "./BriefView";
import { Button, Card, QuietLink } from "./ui";

/** Chat card shown at the end. The brief itself is in the results panel; downloading is optional. */
type Kind = "brief" | "lawyer" | "calendar";

export function ExportsCard({ state, onView }: { state: FlowState; onView?: () => void }) {
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasCalendar = useMemo(() => buildCalendarFile(state) !== null, [state]);
  const hasLawyer = !!state.terms;

  function run(kind: Kind, make: () => void) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    // short delay so the loading state is visible and a double click cannot start two downloads
    window.setTimeout(() => {
      try {
        make();
      } catch {
        setError("That file could not be made. Please try again.");
      } finally {
        setBusy(null);
      }
    }, 350);
  }

  const lawyer = () => run("lawyer", () => downloadText("lawyer-questions.md", "text/markdown", buildLawyerFile(state) ?? ""));
  const calendar = () => run("calendar", () => downloadText("offer-reminders.ics", "text/calendar", buildCalendarFile(state) ?? ""));

  return (
    <Card label="Brief ready" className="ol-card flex flex-wrap items-center justify-between gap-4 !p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full bg-sage-soft text-sage-ink" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 2.5h7l3 3v12H5z" /><path d="M12 2.5v3h3M7.5 10h5M7.5 13h5" /></svg>
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">Your brief is ready</p>
          <p className="text-xs text-ink-3">It is open in the panel. Downloads are optional and stay on your device.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <QuietLink href="/">Start a new offer</QuietLink>
        <Button id="dl-lawyer" className="ol-ghost" onClick={lawyer} loading={busy === "lawyer"} disabled={!hasLawyer || (!!busy && busy !== "lawyer")} disabledReason="Confirm your terms first.">
          Lawyer questions .md
        </Button>
        <Button
          id="dl-calendar"
          className="ol-ghost"
          onClick={calendar}
          loading={busy === "calendar"}
          disabled={!hasCalendar || (!!busy && busy !== "calendar")}
          disabledReason={hasCalendar ? undefined : "No future expiry date to remind you about."}
        >
          Reminders .ics
        </Button>
        <Button onClick={onView} className="ol-ghost md:hidden">View brief</Button>
        <Button id="dl-brief" variant="primary" onClick={() => run("brief", () => downloadBrief(state))} loading={busy === "brief"} disabled={!!busy && busy !== "brief"}>
          Download brief .md
        </Button>
      </div>
      {error && <p role="alert" className="basis-full text-xs text-warn">{error}</p>}
    </Card>
  );
}
