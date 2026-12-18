// The app's opinion on an offer: sign, negotiate, or do not sign as written.
// Rules in code, not AI: the same offer always gets the same opinion, and every reason can be checked.
// It judges the TERMS. It cannot judge the investor as a person or whether the valuation fits the market, and it says so.
import { normsForTerms, type Citation } from "./norms";
import { founderPayoutAt, postMoney, stakes } from "./payout/waterfall";
import type { Terms } from "./types";

export type Level = "fair" | "negotiate" | "stop";
export type Reason = { text: string; ask: string; /** The change as a short noun, for the closing sentence. */ fix: string; weight: number; source?: Citation };
export type Verdict = {
  level: Level;
  headline: string;
  summary: string;
  concerns: Reason[];
  good: string[];
  /** What the founder loses to these terms at one sale price, against the same valuation with standard terms. */
  cost: { exit: number; amount: number; sameAs: number | null } | null;
  /** Important terms nobody has told us. The opinion can change when they are known. */
  unknown: string[];
  next: string;
};

type Key = keyof Terms;
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const short = (n: number) => (n >= 1e6 ? `$${+(n / 1e6).toFixed(n >= 1e7 ? 1 : 2)}M` : usd.format(n));
const pct = (n: number) => `${+(n * 100).toFixed(1)}%`;

/** The same money and valuation with a 1x non-participating preference. */
const standard = (t: Terms): Terms => ({ ...t, liquidationPrefMultiple: Math.min(1, t.liquidationPrefMultiple), participation: "none", capMultiple: undefined });

/** The lower valuation that would pay the founder the same with standard terms, at this sale price. */
function sameAs(t: Terms, exit: number, target: number): number | null {
  const at = (pre: number) => founderPayoutAt({ ...standard(t), preMoneyValuation: pre }, exit);
  let lo = t.investment * 0.05;
  let hi = t.preMoneyValuation;
  if (at(lo) > target || at(hi) < target) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid) < target) lo = mid;
    else hi = mid;
  }
  return Math.round(hi / 100_000) * 100_000;
}

const LABELS: Partial<Record<Key, string>> = {
  liquidationPrefMultiple: "the liquidation preference",
  participation: "participation",
  antiDilution: "anti-dilution",
  boardSeats: "board seats",
  vetoRights: "veto rights",
};

/**
 * `known` lists the terms the founder or the document really stated. A default value is never praised or blamed.
 */
export function assessOffer(t: Terms, known?: ReadonlySet<string>): Verdict {
  const has = (k: Key) => !known || known.has(k);
  const norms = new Map(normsForTerms(t).map((n) => [n.id, n]));
  const src = (id: string) => norms.get(id)?.citation;
  const concerns: Reason[] = [];
  const good: string[] = [];
  const s = stakes(t);
  const own = t.investment / postMoney(t);

  if (has("liquidationPrefMultiple")) {
    const m = t.liquidationPrefMultiple;
    if (m > 1)
      concerns.push({
        weight: m >= 2 ? 3 : 2,
        text: `**${m}x liquidation preference.** They get ${short(m * t.investment)} back before you get anything, for ${short(t.investment)} invested.`,
        ask: "Ask for 1x.", fix: "a 1x preference",
        source: src("liq-multiple"),
      });
    else good.push(`The ${m}x liquidation preference is not above the usual 1x.`);
  }
  if (has("participation")) {
    if (t.participation === "full")
      concerns.push({ weight: 2, text: `**Full participation.** They are paid twice: first their money back, then ${pct(s.investor)} of the rest.`, ask: "Ask for non-participating.", fix: "non-participating shares", source: src("liq-participating-full") });
    else if (t.participation === "capped")
      concerns.push({ weight: 1, text: `**Capped participation.** They are paid twice, up to ${t.capMultiple ?? "a"}${t.capMultiple ? "x" : ""} cap.`, ask: "Ask for non-participating, or a lower cap.", fix: "non-participating shares or a lower cap", source: src("liq-participating-capped") });
    else good.push("It is non-participating, so they are not paid twice.");
  }
  if (has("antiDilution")) {
    if (t.antiDilution === "full-ratchet")
      concerns.push({ weight: 3, text: "**Full ratchet.** If you ever raise at a lower price, their price resets fully and you carry the loss.", ask: "Ask for broad-based weighted average.", fix: "broad-based anti-dilution", source: src("anti-full-ratchet") });
    else if (t.antiDilution === "narrow")
      concerns.push({ weight: 1, text: "**Narrow-based anti-dilution.** You lose more than usual if a later round is at a lower price.", ask: "Ask for broad-based.", fix: "broad-based anti-dilution", source: src("anti-narrow") });
    else if (t.antiDilution === "broad") good.push("Anti-dilution is the standard broad-based kind.");
  }
  if (has("boardSeats") && t.boardSeats) {
    const b = t.boardSeats;
    if (b.investors > b.founders + b.independent)
      concerns.push({ weight: 3, text: `**Investors control the board** (${b.investors} of ${b.founders + b.investors + b.independent} seats). They could replace you or force a sale.`, ask: "Ask for a balanced board with an independent seat.", fix: "a balanced board", source: src("board-investor-majority") });
    else if (b.investors > b.founders)
      concerns.push({ weight: 1, text: `**You have fewer board seats than they do** (${b.founders} against ${b.investors}).`, ask: "Ask for at least as many founder seats.", fix: "equal board seats", source: src("board-balanced") });
    else if (b.founders + b.investors + b.independent > 0) good.push("They do not control the board.");
  }
  if (has("vetoRights") && norms.has("veto-operating"))
    concerns.push({ weight: 2, text: "**Vetoes over daily decisions,** such as budget or hiring. That is control without owning a majority.", ask: "Ask to limit vetoes to major events, like a sale or new senior shares.", fix: "vetoes on major events only", source: src("veto-operating") });
  if (has("dividendPct") && t.dividendPct > 0)
    concerns.push({ weight: 1, text: `**${t.dividendPct}% yearly dividend.** If it builds up each year, their claim grows before you are paid. My chart does not include it.`, ask: "Ask to remove it, or pay it only when declared.", fix: "no yearly dividend", source: src("div-cumulative") });
  if (s.founders < 0.5)
    concerns.push({ weight: 2, text: `**You would keep ${pct(s.founders)}.** Founders fall below half after this round (investor ${pct(s.investor)}, option pool ${pct(s.pool)}).`, ask: "Ask for a higher valuation, less money or a smaller pool.", fix: "a deal that leaves you above half" });
  else if (own > 0.3) concerns.push({ weight: 1, text: `**They take ${pct(own)} in one round.** That leaves less room for later rounds.`, ask: "Ask for a higher valuation or raise less.", fix: "a smaller share for this round" });
  else good.push(`Founders still hold ${pct(s.founders)} after the round.`);
  if (has("optionPoolPct") && t.optionPoolPct > 0.2) concerns.push({ weight: 1, text: `**A ${pct(t.optionPoolPct)} option pool is large,** and it can come out of your side.`, ask: "Ask for a pool sized to your hiring plan.", fix: "a smaller option pool" });

  concerns.sort((a, b) => b.weight - a.weight);
  const score = concerns.reduce((n, c) => n + c.weight, 0);
  const level: Level = score >= 5 ? "stop" : score >= 1 ? "negotiate" : "fair";

  const exit = postMoney(t) * 2;
  const now = founderPayoutAt(t, exit);
  const amount = Math.round(founderPayoutAt(standard(t), exit) - now);
  const eq = amount > 0 ? sameAs(t, exit, now) : null;
  const cost = amount >= 1000 ? { exit, amount, sameAs: eq && eq < t.preMoneyValuation * 0.98 ? eq : null } : null;

  const unknown = (Object.keys(LABELS) as Key[]).filter((k) => !has(k)).map((k) => LABELS[k]!);
  const keyUnknown = !has("liquidationPrefMultiple") || !has("participation");
  const headline = level === "stop" ? "I would not sign this as written." : level === "negotiate" ? "Good to talk, but negotiate before you sign." : keyUnknown ? "Nothing worrying so far, but key terms are missing." : "The terms look fair. I would move forward.";
  const loss = cost
    ? ` At a ${short(cost.exit)} sale, these terms cost you ${short(cost.amount)} compared with standard terms at the same valuation.${cost.sameAs ? ` For you, that is like a ${short(cost.sameAs)} valuation, not ${short(t.preMoneyValuation)}.` : ""}`
    : "";
  const n = concerns.length;
  const summary =
    level === "fair"
      ? `I found no term that is worse than the usual founder-friendly version.${keyUnknown ? " Get the missing terms in writing before you decide." : " Have a lawyer read the full document before you sign."}`
      : `${n === 1 ? "One term works" : `${n} terms work`} against you.${loss}`;
  const fixes = concerns.slice(0, level === "stop" ? 2 : 3).map((c) => c.fix);
  const list = fixes.length < 2 ? fixes.join("") : `${fixes.slice(0, -1).join(", ")} and ${fixes[fixes.length - 1]}`;
  const next =
    level === "fair"
      ? "Next: check the investor, then let a lawyer read the final documents."
      : level === "negotiate"
        ? `If they agree to ${list}, I would move forward.`
        : `I would only go ahead if they agree to ${list}. If they refuse, I would keep looking.`;
  return { level, headline, summary, concerns, good, cost, unknown, next };
}

/** Questions a term sheet cannot answer. The app never claims to know the investor. */
export const INVESTOR_CHECKS = [
  "Talk to two or three founders they backed, including one whose company failed.",
  "Ask if they keep money aside for your next round.",
  "Watch how they react to a fair request. That is how they will act later.",
];

/** Terms that were really stated, from the founder's confirmed draft. */
export const knownTerms = (draft: Record<string, unknown>): Set<string> => new Set(Object.keys(draft).filter((k) => draft[k] !== null && draft[k] !== undefined));

/** For the chat prompt, so the AI gives the same opinion and does not make up its own. */
export function verdictPromptText(t: Terms, known?: ReadonlySet<string>): string {
  const v = assessOffer(t, known);
  return [`opinion: ${v.headline} ${v.summary}`, ...v.concerns.map((c) => `- ${c.text.replace(/\*\*/g, "")} ${c.ask}`), `next: ${v.next}`, ...(v.unknown.length ? [`not stated, so not judged: ${v.unknown.join(", ")}`] : [])].join("\n");
}
