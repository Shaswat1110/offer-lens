import { assessOffer, INVESTOR_CHECKS, knownTerms } from "@/lib/verdict";
import { decisionLog } from "./machine";
import { FIELD_LABEL, FIELD_META, formatField, formatMoney } from "./fields";
import type { FlowState } from "./types";

function show(v: unknown): string {
  if (v === null || v === undefined) return "(none)";
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

/** Markdown brief. Includes the decision log. The exports session can extend or replace this. */
export function buildBrief(s: FlowState): string {
  const L: string[] = [`# Offer brief: ${s.title}`, "", "_Decision support, not legal advice._", ""];
  if (s.terms) {
    const v = assessOffer(s.terms, knownTerms(s.draft));
    L.push("## Opinion on this offer", "", `**${v.headline}** ${v.summary}`, "");
    for (const c of v.concerns) L.push(`- ${c.text} ${c.ask}`);
    for (const g of v.good) L.push(`- Fine: ${g}`);
    L.push("", v.next, "");
    if (v.unknown.length) L.push(`Not stated, so not judged: ${v.unknown.join(", ")}.`, "");
    L.push("Check the investor yourself:", ...INVESTOR_CHECKS.map((c) => `- ${c}`), "", "_A suggestion from fixed rules. You decide._", "");
  }
  L.push("## Approved terms", "");
  for (const m of FIELD_META) {
    const v = s.terms ? (s.terms as Record<string, unknown>)[m.key] : s.draft[m.key];
    const q = s.extraction?.fields[m.key]?.quote;
    L.push(`- **${m.label}:** ${formatField(m.kind, v) || "not set"}${q ? `  \n  > ${q}` : ""}`);
  }
  if (s.payout) {
    L.push("", "## What you receive at each sale price", "", "| Sale price | Investor | Founders and others | Share |", "|---|---|---|---|");
    for (const r of s.payout.rows) L.push(`| ${formatMoney(r.exit)} | ${formatMoney(r.investorPayout)} | ${formatMoney(r.founderPayout)} | ${(r.founderPct * 100).toFixed(0)}% |`);
    L.push("", ...s.payout.assumptions.map((a) => `- ${a}`));
  }
  const asks = s.asks.filter((a) => a.status !== "dropped");
  L.push("", "## Your asks", "", `Priorities: ${s.priorities.join(" > ")}`, "");
  if (!asks.length) L.push("No asks selected.");
  for (const a of [...asks].sort((x, y) => s.priorities.indexOf(x.category) - s.priorities.indexOf(y.category))) L.push(`- **${a.term}** (${a.verdict}): ${a.text}`);
  const log = decisionLog(s);
  L.push("", "## Decision log", "");
  if (!log.length) L.push("No edits. You approved the terms as extracted.");
  for (const e of log) L.push(`- ${e.at}: ${FIELD_LABEL[e.field] ?? e.field}: ${show(e.from)} -> ${show(e.to)}`);
  return L.join("\n") + "\n";
}
