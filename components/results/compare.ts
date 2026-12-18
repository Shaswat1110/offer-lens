/** Puts two saved offers on one chart and says where the lead changes. */
import type { Compare, PayoutResult, Terms } from "@/lib/types";
import { crossoverExit } from "@/lib/payout/compare";
import { computePayout, defaultExits, founderPayoutAt } from "@/lib/payout/waterfall";
import { formatUsd } from "@/lib/exports/format";

export type Offer = { name: string; terms: Terms };
export type ChartPoint = { exit: number; a: number; b?: number };

/** Founder payout of a result at any exit, by straight lines between its rows. */
export function founderAt(result: PayoutResult, exit: number): number {
  const rows = result.rows;
  if (rows.length === 0) return 0;
  if (exit <= rows[0].exit) return rows[0].founderPayout * (exit / rows[0].exit);
  for (let i = 1; i < rows.length; i++) {
    const lo = rows[i - 1];
    const hi = rows[i];
    if (exit <= hi.exit) return lo.founderPayout + ((hi.founderPayout - lo.founderPayout) * (exit - lo.exit)) / (hi.exit - lo.exit);
  }
  return rows[rows.length - 1].founderPayout;
}

export function mergeSeries(a: PayoutResult, b?: PayoutResult): ChartPoint[] {
  const exits = [...new Set([...a.rows.map((r) => r.exit), ...(b?.rows.map((r) => r.exit) ?? [])])].sort((x, y) => x - y);
  return exits.map((exit) => ({ exit, a: founderAt(a, exit), ...(b ? { b: founderAt(b, exit) } : {}) }));
}

/** Both offers at the same sale prices, including the exact crossover. All numbers come from lib/payout, the same math as the chat. */
export function compareOffers(a: Offer, b: Offer): Compare & { a: PayoutResult; b: PayoutResult } {
  const cross = crossoverExit(a.terms, b.terms);
  const grid = [...new Set([...defaultExits(a.terms), ...defaultExits(b.terms), ...(cross ? [cross] : [])])].sort((x, y) => x - y);
  const far = grid[grid.length - 1];
  const gap = (x: number) => founderPayoutAt(a.terms, x) - founderPayoutAt(b.terms, x);
  let note: string;
  if (cross === null) {
    const d = grid.map(gap).find((x) => Math.abs(x) > 0.5) ?? 0;
    note = d === 0 ? "Both offers pay the founder the same in every case shown." : `${d > 0 ? a.name : b.name} pays the founder more, or the same, at every sale price. The gap is ${formatUsd(Math.abs(gap(far)))} at ${formatUsd(far)}.`;
  } else {
    const low = gap(cross * 0.99) > 0;
    note = `${low ? a.name : b.name} pays the founder more if the company sells for less than about ${formatUsd(cross)}. Above that, ${low ? b.name : a.name} pays more.`;
  }
  return { crossoverExit: cross, note, a: computePayout(a.terms, grid), b: computePayout(b.terms, grid) };
}
