import type { Checkpoint } from "@/lib/types";

const TITLES: Record<Checkpoint["id"], string> = {
  terms: "Checkpoint 1: confirm the terms",
  priorities: "Checkpoint 2: confirm the priorities",
};

function show(v: unknown): string {
  if (v === null || v === undefined) return "(empty)";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

/** Decision-log section as Markdown lines. Shows every edit the founder made at a checkpoint. */
export function decisionLogLines(checkpoints: Checkpoint[]): string[] {
  const lines: string[] = [];
  if (checkpoints.length === 0) return ["No checkpoints recorded."];
  for (const c of checkpoints) {
    lines.push(`- ${TITLES[c.id]}: ${c.status === "approved" ? "approved by the founder" : "waiting for the founder"}`);
    for (const e of c.edits) {
      lines.push(`  - ${e.at}: ${e.field} changed from ${show(e.from)} to ${show(e.to)}`);
    }
    if (c.edits.length === 0 && c.status === "approved") lines.push("  - No edits. Accepted as read.");
  }
  return lines;
}

export function decisionLogMarkdown(checkpoints: Checkpoint[]): string {
  return ["## Decision log", "", ...decisionLogLines(checkpoints), ""].join("\n");
}
