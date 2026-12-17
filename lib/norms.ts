// Small hand-written table of market norms. Every row cites an official public source.
// Checked on 2026-12-17 against the NVCA model term sheet text and the YC SAFE pages.
//
// HONESTY RULE: the NVCA model documents are templates with alternatives in brackets.
// They do not say "this is the market". Each row therefore carries `basis`:
//   "model-document"   = the cited text directly contains this term as the model's wording
//   "market-judgement" = the label is this app's judgement; the cited text only shows the term exists or is absent
// This is education, not legal advice.

import type { Terms } from "./types";

export type NormLabel = "standard" | "aggressive" | "unusual";

export type Citation = { source: string; url: string; section: string };

export type Norm = {
  id: string;
  term: string; // human label of the term
  value: string; // human description of the value this row labels
  label: NormLabel;
  basis: "model-document" | "market-judgement";
  why: string; // one or two plain sentences
  citation: Citation;
};

const NVCA: Omit<Citation, "section"> = {
  source: "NVCA Model Term Sheet (2020 version, nvca.org)",
  url: "https://nvca.org/recommends/nvca-2020-term-sheet-2",
};
const YC: Omit<Citation, "section"> = { source: "Y Combinator SAFE documents", url: "https://www.ycombinator.com/documents" };

export const NORMS: Norm[] = [
  {
    id: "liq-1x-nonpart",
    term: "Liquidation preference",
    value: "1x, non-participating",
    label: "standard",
    basis: "model-document",
    why: "Investor gets the greater of its money back or its as-converted share, not both. The NVCA lists this as its first alternative.",
    citation: { ...NVCA, section: "Liquidation Preference, Alternative 1 (non-participating)" },
  },
  {
    id: "liq-multiple",
    term: "Liquidation preference",
    value: "more than 1x",
    label: "aggressive",
    basis: "market-judgement",
    why: "The model leaves the multiple blank ('[__ times]'). A multiple above 1x pays the investor extra before founders get anything. The 'aggressive' label is our judgement.",
    citation: { ...NVCA, section: "Liquidation Preference (multiple left blank)" },
  },
  {
    id: "liq-participating-full",
    term: "Participation",
    value: "full participation (double dip)",
    label: "aggressive",
    basis: "market-judgement",
    why: "Investor takes its preference and then also shares in the rest. The NVCA lists it as Alternative 2, so it is allowed, but it moves money from founders to the investor. The 'aggressive' label is our judgement.",
    citation: { ...NVCA, section: "Liquidation Preference, Alternative 2 (full participating)" },
  },
  {
    id: "liq-participating-capped",
    term: "Participation",
    value: "capped participation",
    label: "aggressive",
    basis: "market-judgement",
    why: "Milder than full participation because the double dip stops at a cap. The NVCA text shown here has no capped alternative, so check the cap level. The label is our judgement.",
    citation: { ...NVCA, section: "Liquidation Preference (only non-participating and full participating are listed)" },
  },
  {
    id: "anti-broad",
    term: "Anti-dilution",
    value: "broad-based weighted average",
    label: "standard",
    basis: "model-document",
    why: "The NVCA term sheet gives this formula (CP2 = CP1 * (A+B) / (A+C)), where A counts all common, preferred as-converted and options.",
    citation: { ...NVCA, section: "Anti-dilution Provisions" },
  },
  {
    id: "anti-narrow",
    term: "Anti-dilution",
    value: "narrow-based weighted average",
    label: "unusual",
    basis: "market-judgement",
    why: "The NVCA formula counts all shares in A. A narrow base counts fewer shares, which makes the adjustment larger. It does not appear in the model term sheet.",
    citation: { ...NVCA, section: "Anti-dilution Provisions (broad-based formula only)" },
  },
  {
    id: "anti-full-ratchet",
    term: "Anti-dilution",
    value: "full ratchet",
    label: "aggressive",
    basis: "market-judgement",
    why: "Resets the investor price to the lowest later price, whatever the size of the new round. It is not in the NVCA model term sheet, which only has the weighted-average formula. The label is our judgement.",
    citation: { ...NVCA, section: "Anti-dilution Provisions (full ratchet is not offered)" },
  },
  {
    id: "pool-in-pre",
    term: "Option pool",
    value: "pool included in the pre-money valuation",
    label: "standard",
    basis: "model-document",
    why: "The model says the pre-money valuation 'shall include' an unallocated employee option pool, so the pool dilutes existing holders, not the new investor.",
    citation: { ...NVCA, section: "Price (fully-diluted pre-money valuation includes the option pool)" },
  },
  {
    id: "board-balanced",
    term: "Board",
    value: "founders and investors balanced, with an independent",
    label: "standard",
    basis: "model-document",
    why: "The model board mixes lead investor, other investors, a common holder, the CEO and an independent person acceptable to the others.",
    citation: { ...NVCA, section: "Board of Directors" },
  },
  {
    id: "board-investor-majority",
    term: "Board",
    value: "investors hold a board majority",
    label: "aggressive",
    basis: "market-judgement",
    why: "The model has no investor-majority board. With a majority the investors can decide hiring, firing and a sale without founders. The label is our judgement.",
    citation: { ...NVCA, section: "Board of Directors (mixed composition with an independent)" },
  },
  {
    id: "veto-core",
    term: "Veto rights",
    value: "veto over charter changes, new senior stock, a sale, or paying dividends first",
    label: "standard",
    basis: "model-document",
    why: "These are the core protective provisions in the model. They protect the investor's preferred stock rights.",
    citation: { ...NVCA, section: "Protective Provisions" },
  },
  {
    id: "veto-operating",
    term: "Veto rights",
    value: "veto over day-to-day matters (hire or fire executives, budget, strategy, IP)",
    label: "aggressive",
    basis: "market-judgement",
    why: "The model lists items like hiring and firing executives only as optional bracketed 'Matters Requiring Preferred Director Approval'. A long list gives investors control without owning a majority. The label is our judgement.",
    citation: { ...NVCA, section: "Matters Requiring Preferred Director Approval (bracketed, optional)" },
  },
  {
    id: "div-noncumulative",
    term: "Dividends",
    value: "none, or only when and if paid to common (as-converted)",
    label: "standard",
    basis: "model-document",
    why: "The model's first alternative pays dividends on an as-converted basis when paid on common. Its second is non-cumulative, only when declared.",
    citation: { ...NVCA, section: "Dividends, Alternatives 1 and 2" },
  },
  {
    id: "div-cumulative",
    term: "Dividends",
    value: "cumulative dividend that builds up each year",
    label: "aggressive",
    basis: "market-judgement",
    why: "A cumulative dividend adds to the investor's claim every year, so a later sale pays them more first. The model lists it as Alternative 3. The label is our judgement.",
    citation: { ...NVCA, section: "Dividends, Alternative 3 (cumulative)" },
  },
  {
    id: "safe-postmoney",
    term: "SAFE",
    value: "post-money SAFE with a valuation cap",
    label: "standard",
    basis: "model-document",
    why: "YC says the post-money SAFE has been its standard since 2018. The cap is a post-money valuation, so the investor's percentage is fixed before later SAFEs.",
    citation: { ...YC, section: "Post-money SAFE" },
  },
  {
    id: "safe-no-interest",
    term: "SAFE",
    value: "no interest and no maturity date",
    label: "standard",
    basis: "model-document",
    why: "YC describes a SAFE as having no interest and no maturity date. A note that adds interest or a due date is different from a SAFE.",
    citation: { ...YC, section: "What is a SAFE" },
  },
];

const byId = new Map(NORMS.map((n) => [n.id, n]));

/** Norms that apply to a confirmed deal. Pure function; no AI. */
export function normsForTerms(t: Partial<Terms>): Norm[] {
  const ids: string[] = [];
  if (t.liquidationPrefMultiple !== undefined && t.liquidationPrefMultiple > 1) ids.push("liq-multiple");
  if (t.liquidationPrefMultiple === 1 && (t.participation ?? "none") === "none") ids.push("liq-1x-nonpart");
  if (t.participation === "full") ids.push("liq-participating-full");
  if (t.participation === "capped") ids.push("liq-participating-capped");
  if (t.antiDilution === "broad") ids.push("anti-broad");
  if (t.antiDilution === "narrow") ids.push("anti-narrow");
  if (t.antiDilution === "full-ratchet") ids.push("anti-full-ratchet");
  if (t.optionPoolInPreMoney === true && (t.optionPoolPct ?? 0) > 0) ids.push("pool-in-pre");
  if (t.boardSeats) {
    const { founders, investors, independent } = t.boardSeats;
    ids.push(investors > founders + independent ? "board-investor-majority" : "board-balanced");
  }
  if (t.vetoRights && t.vetoRights.length > 0) {
    const operating = /hire|fire|budget|business plan|strategy|compensation|ip\b|intellectual|annual plan|executive/i;
    ids.push(t.vetoRights.some((v) => operating.test(v)) ? "veto-operating" : "veto-core");
  }
  if (t.dividendPct !== undefined) ids.push(t.dividendPct > 0 ? "div-cumulative" : "div-noncumulative");
  return [...new Set(ids)].map((i) => byId.get(i)!).filter(Boolean);
}

/** Compact text for the chat prompt. */
export function normsPromptText(): string {
  return NORMS.map((n) => `- [${n.label}] ${n.term}: ${n.value}. ${n.why} (Source: ${n.citation.source}, ${n.citation.section}; basis: ${n.basis})`).join("\n");
}
