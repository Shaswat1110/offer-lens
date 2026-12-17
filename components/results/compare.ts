/**
 * Adapter point: compareOffers() is a local stand-in for the math session's Compare.
 * At merge, replace the body with a call into lib/payout and keep the signature.
 */
import type { Compare, PayoutResult } from "@/lib/types";
import { formatUsd } from "@/lib/exports/format";

export type Series = { name: string; result: PayoutResult };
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

export function compareOffers(a: Series, b: Series): Compare {
  const pts = mergeSeries(a.result, b.result);
  let cross: number | null = null;
  for (let i = 1; i < pts.length; i++) {
    const d0 = pts[i - 1].a - pts[i - 1].b!;
    const d1 = pts[i].a - pts[i].b!;
    // Tolerance: a diff within half a dollar counts as zero (exact ties at grid points).
    const z0 = Math.abs(d0) < 0.5 ? 0 : d0;
    const z1 = Math.abs(d1) < 0.5 ? 0 : d1;
    if (z0 !== 0 && (z0 * z1 < 0 || z1 === 0)) {
      cross = pts[i - 1].exit + ((pts[i].exit - pts[i - 1].exit) * d0) / (d0 - d1);
      break;
    }
  }
  const first = pts[0];
  const last = pts[pts.length - 1];
  const better = (p: ChartPoint) => (p.a > p.b! ? a.name : b.name);
  let note: string;
  if (cross === null) {
    const diff = Math.abs(last.a - last.b!);
    note = diff === 0 ? "Both offers pay the founder the same in every case shown." : `${better(last)} pays the founder more at every exit shown. The gap is ${formatUsd(diff)} at ${formatUsd(last.exit)}.`;
  } else {
    note = `${better(first)} pays the founder more if the company sells for less than about ${formatUsd(cross)}. Above that, ${better(last)} pays more. Crossover found by straight-line steps between the table rows.`;
  }
  return { crossoverExit: cross, note };
}
