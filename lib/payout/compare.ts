/**
 * Compare two offers by founder payout. Pure maths, no AI.
 *
 * Assumptions, in plain words:
 * - Both offers use the same waterfall rules as waterfall.ts (one round, one investor class).
 * - Founder payout is a straight-line function of the exit value between a few "kink" points
 *   (preference paid, cap reached, investor converts). So the crossover is found exactly:
 *   we list all kink points of both offers and look for the first sign change of the
 *   difference between the two payouts. No guessing, no iteration.
 * - Crossover = the lowest exit above $0 where the founder payouts are equal AND the better offer flips.
 *   If the payouts never cross (one offer is always at least as good), crossoverExit is null.
 * - Exits shared by both offers are given by the caller. If none are given, a grid based on the larger post-money is used.
 */
import type { Compare, PayoutResult, Terms } from "../types";
import { defaultExits, fmtUsd, founderPayoutAt, postMoney, stakes } from "./waterfall";
import { computePayout } from "./waterfall";

export type OfferComparison = Compare & {
  a: PayoutResult;
  b: PayoutResult;
  /** Per exit: who pays the founders more. */
  winnerByExit: { exit: number; winner: "A" | "B" | "tie"; difference: number }[];
};

/** Exit values where the founder payout line of one offer changes slope. */
function kinks(t: Terms): number[] {
  const own = stakes(t).investor;
  const pref = t.liquidationPrefMultiple * t.investment;
  const out = [pref];
  if (own > 0) {
    out.push(pref / own); // non-participating investor converts here
    if (t.participation === "capped" && t.capMultiple !== undefined) {
      const cap = t.capMultiple * t.investment;
      out.push(pref + (cap - pref) / own, cap / own);
    }
  }
  if (t.participation === "capped" && t.capMultiple !== undefined) out.push(t.capMultiple * t.investment);
  return out.filter((x) => Number.isFinite(x) && x > 0);
}

/** Lowest exit > 0 where founder payouts of a and b are equal and the lead changes. Null if none. */
export function crossoverExit(a: Terms, b: Terms): number | null {
  const pts = [...new Set([...kinks(a), ...kinks(b)])].sort((x, y) => x - y);
  const last = pts.length ? pts[pts.length - 1] : 1;
  const far = Math.max(last, postMoney(a), postMoney(b)) * 1000;
  const grid = [...pts, far];
  const diff = (x: number) => founderPayoutAt(a, x) - founderPayoutAt(b, x);
  const eps = (x: number) => 1e-9 * Math.max(1, x);

  let prevX = 0;
  let prevD = 0;
  let prevSign = 0;
  let zeroX: number | null = null;
  for (const x of grid) {
    const d = diff(x);
    const s = Math.abs(d) <= eps(x) ? 0 : Math.sign(d);
    if (s === 0) {
      if (zeroX === null) zeroX = x;
    } else {
      if (prevSign !== 0 && s !== prevSign) {
        if (zeroX !== null) return zeroX;
        return prevX + ((x - prevX) * prevD) / (prevD - d);
      }
      prevSign = s;
      zeroX = null;
    }
    prevX = x;
    prevD = d;
  }
  return null;
}

export function compareOffers(a: Terms, b: Terms, exits: number[]): OfferComparison {
  const grid =
    exits.length > 0 ? exits : (postMoney(a) >= postMoney(b) ? defaultExits(a) : defaultExits(b));
  const pa = computePayout(a, grid);
  const pb = computePayout(b, grid);
  const winnerByExit = grid.map((exit, i) => {
    const difference = pa.rows[i].founderPayout - pb.rows[i].founderPayout;
    const tie = Math.abs(difference) <= 1e-6 * Math.max(1, exit);
    return { exit, winner: tie ? ("tie" as const) : difference > 0 ? ("A" as const) : ("B" as const), difference };
  });
  const cross = crossoverExit(a, b);

  const nameA = a.investorName;
  const nameB = b.investorName === a.investorName ? `${b.investorName} (B)` : b.investorName;
  const aWins = winnerByExit.filter((w) => w.winner === "A").length;
  const bWins = winnerByExit.filter((w) => w.winner === "B").length;
  const lead = (w: "A" | "B") => (w === "A" ? `Offer A (${nameA})` : `Offer B (${nameB})`);
  let note: string;
  if (aWins === 0 && bWins === 0) {
    note = "Founders get the same money from both offers at every exit shown.";
  } else if (cross === null) {
    const w = aWins > 0 ? "A" : "B";
    note = `${lead(w)} pays founders at least as much at every exit value, with no crossover.`;
  } else {
    // Just below the crossover the lead is the sign of the difference at a point under it.
    const below: "A" | "B" = founderPayoutAt(a, cross * 0.99) > founderPayoutAt(b, cross * 0.99) ? "A" : "B";
    const above = below === "A" ? "B" : "A";
    note =
      `Below an exit of about ${fmtUsd(cross)}, ${lead(below)} pays founders more. ` +
      `Above it, ${lead(above)} pays more. At ${fmtUsd(cross)} the founder payouts are equal.`;
  }
  const valuationNote =
    a.preMoneyValuation > b.preMoneyValuation && bWins > aWins
      ? " The offer with the higher valuation is not the better deal for founders at most exits, because its other terms take more."
      : b.preMoneyValuation > a.preMoneyValuation && aWins > bWins
        ? " The offer with the higher valuation is not the better deal for founders at most exits, because its other terms take more."
        : "";

  return { a: pa, b: pb, winnerByExit, crossoverExit: cross, note: note + valuationNote };
}
