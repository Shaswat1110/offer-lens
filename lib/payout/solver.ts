/**
 * Negotiation solver: sensitivity ranking and walk-away line. Pure maths, no AI.
 *
 * Assumptions, in plain words:
 * - Negotiable terms that change the payout: liquidation preference multiple, participation, pre-money
 *   valuation, and where the option pool sits (pre-money or not).
 *   Anti-dilution (full ratchet / narrow) is listed as a lever but has zero payout effect here, because
 *   it only matters in a later down round, which is not modelled.
 * - "One step toward the founder": pref above 1x -> 1x; full or capped participation -> non-participating;
 *   valuation +10% (investment stays the same, so the investor owns less);
 *   pool in pre-money -> pool on top; full ratchet / narrow -> broad.
 * - Sensitivity gain = new founder payout minus current founder payout, at each given exit.
 *   Rank = average gain over the exits, highest first.
 * - Walk-away: the founder gives a target payout at one exit. For each term we find the SMALLEST change
 *   (by bisection, the payout moves one way as the term moves) that reaches the target on its own.
 *   If one term alone cannot reach it, we report the full step and say it is not enough alone.
 * - Verdicts in the walk-away result:
 *     must-have     = the target cannot be reached without this change, even if every other change is won;
 *                     (also: a full-ratchet clause, whose cost cannot be put in dollars here)
 *     nice-to-have  = helps, but the target is still reachable without it
 *     can-give-up   = adds less than 10% of the gap, or nothing
 *   If the target is out of reach even with every change, feasible = false and no term is a must-have.
 * - Valuation is capped at 5x the current pre-money in the search; a higher ask is reported as not reachable.
 */
import type { Lever, Terms } from "../types";
import { founderPayoutAt, fmtUsd } from "./waterfall";

export type LeverKind = "pref" | "participation" | "valuation" | "pool" | "antiDilution";

export type LeverDetail = Lever & {
  kind: LeverKind;
  /** Terms after the one-step change (for the UI "what if"). */
  stepTerms: Terms;
  /** Walk-away only: smallest change that reaches the target alone, or null. */
  minimalTerms: Terms | null;
  meetsTargetAlone: boolean;
};

const mult = (x: number) => `${Number.isInteger(x) ? x : +x.toFixed(2)}x`;
const partName = (t: Terms) =>
  t.participation === "none" ? "non-participating" : t.participation === "full" ? "full participating" : `participating capped at ${mult(t.capMultiple ?? 0)}`;

/** One-step changes toward the founder. Only terms that are currently unfavourable are offered. */
function steps(t: Terms): { kind: LeverKind; term: string; change: string; to: Terms }[] {
  const out: { kind: LeverKind; term: string; change: string; to: Terms }[] = [];
  if (t.liquidationPrefMultiple > 1) {
    out.push({ kind: "pref", term: "Liquidation preference", change: `${mult(t.liquidationPrefMultiple)} -> 1x`, to: { ...t, liquidationPrefMultiple: 1 } });
  }
  if (t.participation !== "none") {
    out.push({ kind: "participation", term: "Participation", change: `${partName(t)} -> non-participating`, to: { ...t, participation: "none", capMultiple: undefined } });
  }
  out.push({ kind: "valuation", term: "Pre-money valuation", change: `${fmtUsd(t.preMoneyValuation)} -> ${fmtUsd(t.preMoneyValuation * 1.1)} (+10%)`, to: { ...t, preMoneyValuation: t.preMoneyValuation * 1.1 } });
  if (t.optionPoolPct > 0 && t.optionPoolInPreMoney) {
    out.push({ kind: "pool", term: "Option pool placement", change: "pool in pre-money -> pool added after the round (dilutes everyone)", to: { ...t, optionPoolInPreMoney: false } });
  }
  if (t.antiDilution === "full-ratchet" || t.antiDilution === "narrow") {
    out.push({
      kind: "antiDilution",
      term: "Anti-dilution",
      change: `${t.antiDilution} -> broad-based (protects founders in a down round; not in the payout table)`,
      to: { ...t, antiDilution: "broad" },
    });
  }
  return out;
}

function gains(base: Terms, changed: Terms, exits: number[]): Record<number, number> {
  const g: Record<number, number> = {};
  for (const e of exits) g[e] = founderPayoutAt(changed, e) - founderPayoutAt(base, e);
  return g;
}
const avg = (g: Record<number, number>) => {
  const v = Object.values(g);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
};

/**
 * Rank every one-step change by the average founder gain over the exits.
 * Verdict here is a quick label from relative impact: >= 40% of the total gain = must-have,
 * any gain = nice-to-have, no gain = can-give-up (full ratchet stays nice-to-have; see header).
 */
export function sensitivity(terms: Terms, exits: number[]): LeverDetail[] {
  const items = steps(terms).map((s) => {
    const founderGainAtExit = gains(terms, s.to, exits);
    return { s, founderGainAtExit, score: avg(founderGainAtExit) };
  });
  const total = items.reduce((sum, i) => sum + Math.max(0, i.score), 0);
  return items
    .sort((x, y) => y.score - x.score)
    .map(({ s, founderGainAtExit, score }) => ({
      kind: s.kind,
      term: s.term,
      change: s.change,
      founderGainAtExit,
      verdict:
        s.kind === "antiDilution" && s.to.antiDilution === "broad" && score <= 0
          ? "nice-to-have"
          : total > 0 && score / total >= 0.4
            ? "must-have"
            : score > 1e-9
              ? "nice-to-have"
              : "can-give-up",
      stepTerms: s.to,
      minimalTerms: null,
      meetsTargetAlone: false,
    }));
}

export type WalkAway = {
  exit: number;
  target: number;
  currentFounderPayout: number;
  gap: number;
  /** True if every change together reaches the target. */
  feasible: boolean;
  /** Founder payout if every one-step change is won. */
  bestCaseFounderPayout: number;
  levers: LeverDetail[];
  summary: string;
};

/** Largest/smallest x in [lo, hi] where f(x) >= target; f must move one way only. Returns null if hi side fails. */
function bisect(f: (x: number) => number, target: number, nearBase: number, farEnd: number): number | null {
  // nearBase = current value (target not met), farEnd = most founder-friendly value
  if (f(farEnd) < target - 1e-9) return null;
  let bad = nearBase;
  let good = farEnd;
  for (let i = 0; i < 80; i++) {
    const mid = (bad + good) / 2;
    if (f(mid) >= target) good = mid;
    else bad = mid;
  }
  return good;
}

/** Smallest single-term change that reaches `target` founder payout at `exit`. */
function minimalChange(t: Terms, kind: LeverKind, to: Terms, target: number, exit: number): Terms | null {
  const f = (x: Terms) => founderPayoutAt(x, exit);
  if (f(t) >= target) return t;
  switch (kind) {
    case "pref": {
      const m = bisect((x) => f({ ...t, liquidationPrefMultiple: x }), target, t.liquidationPrefMultiple, 1);
      return m === null ? null : { ...t, liquidationPrefMultiple: m };
    }
    case "participation": {
      if (f(to) < target - 1e-9) return null;
      // Full participation can be softened with a cap first. Cap multiple equal to the pref multiple = non-participating.
      const floor = t.liquidationPrefMultiple;
      const start = t.participation === "capped" && t.capMultiple !== undefined ? t.capMultiple : 20;
      const c = bisect((x) => f({ ...t, participation: "capped", capMultiple: x }), target, start, floor);
      return c === null ? to : { ...t, participation: "capped", capMultiple: c };
    }
    case "valuation": {
      const p = bisect((x) => f({ ...t, preMoneyValuation: x }), target, t.preMoneyValuation, t.preMoneyValuation * 5);
      return p === null ? null : { ...t, preMoneyValuation: p };
    }
    default:
      return f(to) >= target ? to : null;
  }
}

function describe(t: Terms, m: Terms, kind: LeverKind): string {
  if (kind === "pref") return `${mult(t.liquidationPrefMultiple)} -> ${mult(m.liquidationPrefMultiple)}`;
  if (kind === "valuation") return `${fmtUsd(t.preMoneyValuation)} -> ${fmtUsd(m.preMoneyValuation)} (+${(((m.preMoneyValuation / t.preMoneyValuation) - 1) * 100).toFixed(0)}%)`;
  if (kind === "participation") return `${partName(t)} -> ${partName(m)}`;
  return "";
}

/**
 * Walk-away line. `exits` are the exits to report gains at; the target exit is always included.
 */
export function walkAway(terms: Terms, target: { exit: number; founderPayout: number }, exits: number[] = []): WalkAway {
  const grid = [...new Set([target.exit, ...exits])].sort((a, b) => a - b);
  const current = founderPayoutAt(terms, target.exit);
  const gap = Math.max(0, target.founderPayout - current);
  const st = steps(terms);

  // Best case: every change won, applied together.
  const apply = (skip?: LeverKind) => st.filter((s) => s.kind !== skip).reduce((acc, s) => ({ ...acc, ...diffOnly(terms, s.to) }), terms);
  const all = apply();
  const best = founderPayoutAt(all, target.exit);
  const minimals = st.map((s) => (gap > 0 ? minimalChange(terms, s.kind, s.to, target.founderPayout, target.exit) : terms));
  // Reachable if all one-step changes together do it, or if one term alone can (valuation may need more than +10%).
  const feasible = best >= target.founderPayout - 1e-9 || (gap > 0 && minimals.some((m) => m !== null));

  const levers: LeverDetail[] = st.map((s, i) => {
    const minimal = minimals[i];
    const without = founderPayoutAt(apply(s.kind), target.exit);
    const stepGain = founderPayoutAt(s.to, target.exit) - current;
    let verdict: Lever["verdict"];
    if (feasible && gap > 0 && without < target.founderPayout - 1e-9) verdict = "must-have";
    else if (s.kind === "antiDilution" && s.to.antiDilution === "broad" && terms.antiDilution === "full-ratchet") verdict = "must-have";
    else if (stepGain <= 1e-9 || (gap > 0 && stepGain < 0.1 * gap)) verdict = "can-give-up";
    else verdict = "nice-to-have";
    const alone = minimal !== null && gap > 0;
    const change =
      gap === 0
        ? s.change
        : alone
          ? `${describe(terms, minimal, s.kind) || s.change} (smallest change that reaches the target alone)`
          : `${s.change} (not enough alone)`;
    return {
      kind: s.kind,
      term: s.term,
      change,
      founderGainAtExit: gains(terms, s.to, grid),
      verdict,
      stepTerms: s.to,
      minimalTerms: alone ? minimal : null,
      meetsTargetAlone: alone,
    };
  });

  const order = { "must-have": 0, "nice-to-have": 1, "can-give-up": 2 } as const;
  levers.sort((a, b) => order[a.verdict] - order[b.verdict] || avg(b.founderGainAtExit) - avg(a.founderGainAtExit));

  const summary =
    gap === 0
      ? `Founders already get ${fmtUsd(current)} at a ${fmtUsd(target.exit)} exit, which meets the target of ${fmtUsd(target.founderPayout)}.`
      : feasible
        ? `At a ${fmtUsd(target.exit)} exit founders get ${fmtUsd(current)}; the target is ${fmtUsd(target.founderPayout)} (gap ${fmtUsd(gap)}). It is reachable by negotiating: ${levers.filter((l) => l.verdict === "must-have").map((l) => l.term).join(", ") || "any of the changes below"}.`
        : `At a ${fmtUsd(target.exit)} exit founders get ${fmtUsd(current)}; the target is ${fmtUsd(target.founderPayout)}. Even with every change below, they would get ${fmtUsd(best)}, so the target is out of reach with this offer.`;

  return { exit: target.exit, target: target.founderPayout, currentFounderPayout: current, gap, feasible, bestCaseFounderPayout: best, levers, summary };
}

/** Only the fields that differ between base and changed, so several changes can be merged. */
function diffOnly(base: Terms, changed: Terms): Partial<Terms> {
  const d: Record<string, unknown> = {};
  for (const k of Object.keys(changed) as (keyof Terms)[]) {
    if (changed[k] !== base[k]) d[k] = changed[k];
  }
  return d as Partial<Terms>;
}
