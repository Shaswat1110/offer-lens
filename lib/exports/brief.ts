import type { Checkpoint, Lever, PayoutResult, Terms } from "@/lib/types";
import { decisionLogLines } from "./decisionLog";
import { formatDate, formatPct, formatUsd } from "./format";
import { buildLawyerQuestions } from "./lawyerQuestions";

export type BriefInput = {
  offerName: string;
  terms: Terms;
  result: PayoutResult;
  sensitivity: Lever[];
  walkAway: Lever[];
  exits: number[]; // exits shown in lever gain columns
  founderTarget?: number; // USD
  targetExit?: number;
  decisionLog: Checkpoint[];
  generatedOn: string; // ISO date, passed in so output is deterministic
};

type Block =
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] };
export type Section = { title: string; blocks: Block[] };

const VERDICT_LABEL: Record<Lever["verdict"], string> = {
  "must-have": "Must have",
  "nice-to-have": "Nice to have",
  "can-give-up": "Can give up",
};

function leverRows(levers: Lever[], exits: number[]): string[][] {
  return levers.map((l) => [
    l.term,
    l.change,
    VERDICT_LABEL[l.verdict],
    ...exits.map((e) => (l.founderGainAtExit[e] === undefined ? "n/a" : `+${formatUsd(l.founderGainAtExit[e])}`)),
  ]);
}

/** One section model feeds both Markdown and HTML, so the two never drift apart. */
export function buildBriefSections(i: BriefInput): Section[] {
  const t = i.terms;
  const sections: Section[] = [];

  sections.push({
    title: "The offer",
    blocks: [
      {
        kind: "table",
        head: ["Term", "Value"],
        rows: [
          ["Investor", t.investorName],
          ["Investment", formatUsd(t.investment)],
          ["Pre-money valuation", formatUsd(t.preMoneyValuation)],
          ["Post-money valuation", formatUsd(i.result.postMoney)],
          ["Investor ownership", formatPct(i.result.investorOwnership)],
          ["Option pool", `${formatPct(t.optionPoolPct)} of post-money (${t.optionPoolInPreMoney ? "in pre-money" : "in post-money"})`],
          ["Liquidation preference", `${t.liquidationPrefMultiple}x, ${t.participation === "none" ? "non-participating" : t.participation === "capped" ? `participating, capped at ${t.capMultiple ?? "?"}x` : "fully participating"}`],
          ["Anti-dilution", t.antiDilution],
          ["Dividend", t.dividendPct ? `${t.dividendPct}%` : "none"],
          ["Veto rights", t.vetoRights.length ? t.vetoRights.join("; ") : "none listed"],
          ["Offer expires", t.expiryDate ? formatDate(t.expiryDate) : "not stated"],
        ],
      },
    ],
  });

  sections.push({
    title: "What the founder receives",
    blocks: [
      {
        kind: "table",
        head: ["Exit value", "Founder receives", "Founder share", "Formula"],
        rows: i.result.rows.map((r) => [formatUsd(r.exit), formatUsd(r.founderPayout), formatPct(r.founderPct), r.formula]),
      },
      { kind: "ul", items: i.result.assumptions },
    ],
  });

  if (i.founderTarget !== undefined && i.targetExit !== undefined) {
    const row = i.result.rows.find((r) => r.exit === i.targetExit);
    const gap = row ? i.founderTarget - row.founderPayout : null;
    sections.push({
      title: "Founder target",
      blocks: [
        {
          kind: "p",
          text:
            `Target: ${formatUsd(i.founderTarget)} at a ${formatUsd(i.targetExit)} exit.` +
            (row && gap !== null
              ? gap > 0
                ? ` Current offer pays ${formatUsd(row.founderPayout)}. Gap = ${formatUsd(i.founderTarget)} - ${formatUsd(row.founderPayout)} = ${formatUsd(gap)}.`
                : ` Current offer already pays ${formatUsd(row.founderPayout)}, which meets the target.`
              : ""),
        },
      ],
    });
  }

  const exitHead = i.exits.map((e) => `Gain at ${formatUsd(e)}`);
  sections.push({
    title: "What to ask for, ranked by founder gain",
    blocks: [{ kind: "table", head: ["Term", "Change", "Priority", ...exitHead], rows: leverRows(i.sensitivity, i.exits) }],
  });
  sections.push({
    title: "Walk-away position",
    blocks: [
      { kind: "p", text: "Lowest set of changes the founder would accept. Anything marked must have is a condition to sign." },
      { kind: "table", head: ["Term", "Change", "Priority", ...exitHead], rows: leverRows(i.walkAway, i.exits) },
    ],
  });

  sections.push({
    title: "Questions for my lawyer",
    blocks: [{ kind: "ol", items: buildLawyerQuestions(t).map((q) => `${q.topic}: ${q.question}`) }],
  });

  sections.push({ title: "Decision log", blocks: [{ kind: "ul", items: decisionLogLines(i.decisionLog).map((l) => (l.startsWith(" ") ? "Edit " + l.replace(/^\s*- /, "") : l.replace(/^- /, ""))) }] });
  return sections;
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

export function buildBriefMarkdown(i: BriefInput): string {
  const out: string[] = [`# Negotiation brief: ${i.offerName}`, "", `Prepared on ${formatDate(i.generatedOn)}. Every number comes from the formula shown beside it.`, ""];
  for (const s of buildBriefSections(i)) {
    out.push(`## ${s.title}`, "");
    for (const b of s.blocks) {
      if (b.kind === "p") out.push(b.text, "");
      else if (b.kind === "ul") out.push(...b.items.map((x) => `- ${x}`), "");
      else if (b.kind === "ol") out.push(...b.items.map((x, n) => `${n + 1}. ${x}`), "");
      else out.push(`| ${b.head.map(cell).join(" | ")} |`, `| ${b.head.map(() => "---").join(" | ")} |`, ...b.rows.map((r) => `| ${r.map(cell).join(" | ")} |`), "");
    }
  }
  out.push("---", "_Prepared on the founder's device. Nothing was sent to anyone. This is not legal or investment advice._", "");
  return out.join("\n");
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Self-contained, print-friendly page. Open it and use the browser print dialog to save as PDF. */
export function buildBriefHtml(i: BriefInput): string {
  const body: string[] = [];
  for (const s of buildBriefSections(i)) {
    body.push(`<section><h2>${escapeHtml(s.title)}</h2>`);
    for (const b of s.blocks) {
      if (b.kind === "p") body.push(`<p>${escapeHtml(b.text)}</p>`);
      else if (b.kind === "ul") body.push(`<ul>${b.items.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`);
      else if (b.kind === "ol") body.push(`<ol>${b.items.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ol>`);
      else
        body.push(
          `<table><thead><tr>${b.head.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${b.rows
            .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
            .join("")}</tbody></table>`,
        );
    }
    body.push("</section>");
  }
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Negotiation brief: ${escapeHtml(i.offerName)}</title>
<style>
body{font:14px/1.5 system-ui,sans-serif;color:#111;max-width:780px;margin:2rem auto;padding:0 1rem}
h1{font-size:22px;margin:0 0 .25rem}h2{font-size:16px;margin:1.5rem 0 .5rem;break-after:avoid}
table{border-collapse:collapse;width:100%;font-size:12px;break-inside:avoid}
th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f3f3f3}
.meta,footer{color:#555;font-size:12px}
@media print{body{margin:0;max-width:none}section{break-inside:auto}}
</style></head><body>
<h1>Negotiation brief: ${escapeHtml(i.offerName)}</h1>
<p class="meta">Prepared on ${escapeHtml(formatDate(i.generatedOn))}. Every number comes from the formula shown beside it.</p>
${body.join("\n")}
<footer>Prepared on the founder's device. Nothing was sent to anyone. This is not legal or investment advice.</footer>
</body></html>`;
}
