"use client";
import { buildBrief } from "@/lib/flow/brief";
import type { FlowState } from "@/lib/flow/types";
import { Button, Card, QuietLink } from "./ui";

// Slot for the exports session: replace the body to add lawyer questions and the calendar file.
export function ExportsCard({ state }: { state: FlowState }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([buildBrief(state)], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "offer-brief.md";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Card label="Exports" className="flex flex-wrap items-center justify-between gap-3 shadow-float">
      <div className="flex gap-4 text-sm">
        <QuietLink href="/">Start a new offer</QuietLink>
        <QuietLink href="/history">History</QuietLink>
      </div>
      <Button variant="primary" onClick={download}>
        Download brief
      </Button>
    </Card>
  );
}
