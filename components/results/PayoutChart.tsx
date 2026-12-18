"use client";

import { useSyncExternalStore } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PayoutResult } from "@/lib/types";
import { formatPct, formatUsd } from "@/lib/exports/format";
import { mergeSeries } from "./compare";

// Navy (first line, the founder) and gold (second line, the investor or the second offer): different in lightness as well as hue.
// Lines also differ by dash and marker shape, so color is never the only cue.
export const SERIES_COLORS = { a: "var(--ol-navy, #0F1E2E)", b: "#B88A2A" } as const;

function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

type Props = {
  a: { name: string; result: PayoutResult };
  b?: { name: string; result: PayoutResult };
  crossoverExit?: number | null;
  height?: number;
  /** "pct" plots the share of the sale price the founder keeps. Both results must use the same sale prices. */
  metric?: "usd" | "pct";
  /** Single-offer view: add a gold dashed line for what the investor receives. */
  showInvestor?: boolean;
  /** False keeps the full height with no lines yet, so the page does not move when the chart appears. */
  ready?: boolean;
};

export function PayoutChart({ a, b, crossoverExit, height = 340, metric = "usd", showInvestor = false, ready = true }: Props) {
  const reduced = useReducedMotion();
  const pct = metric === "pct";
  const fmt = pct ? (v: number) => formatPct(v) : formatUsd;
  const data = pct
    ? a.result.rows.map((r, i) => ({ exit: r.exit, a: r.founderPct, ...(b ? { b: b.result.rows[i]?.founderPct ?? 0 } : {}) }))
    : mergeSeries(a.result, b?.result);
  const inv = showInvestor && !b && !pct;
  const plotted: Array<{ exit: number; a: number; b?: number; inv?: number }> = inv ? data.map((d, i) => ({ ...d, inv: a.result.rows[i]?.investorPayout })) : data;
  const last = data[data.length - 1];
  const summary =
    `Line chart of founder payout against company sale price, from ${formatUsd(data[0].exit)} to ${formatUsd(last.exit)}. ` +
    `${a.name} ${pct ? "leaves the founder" : "pays the founder"} ${fmt(last.a)} at ${formatUsd(last.exit)}.` +
    (b ? ` ${b.name} ${pct ? "leaves" : "pays"} ${fmt(last.b ?? 0)}.` : "") +
    (crossoverExit ? ` The two lines cross at about ${formatUsd(crossoverExit)}.` : "") +
    " A table with every value follows the chart.";

  return (
    <figure className="m-0 text-ink-3">
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 px-1 text-[13px] text-ink-2" aria-hidden>
        <li className="flex items-center gap-2"><span className="h-[3px] w-5 rounded" style={{ background: SERIES_COLORS.a }} />{inv ? `You receive, ${a.name} offer` : a.name}</li>
        {b && <li className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed" style={{ borderColor: SERIES_COLORS.b }} />{b.name}</li>}
        {inv && <li className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed" style={{ borderColor: SERIES_COLORS.b }} />Investor receives</li>}
      </ul>
      <div role="img" aria-label={summary} style={{ height }} className="ol-chart w-full">
        {ready && <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
          <LineChart data={plotted} margin={{ top: 12, right: 16, bottom: 8, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--ol-grid, rgba(15,30,46,0.13))" />
            <XAxis
              dataKey="exit"
              type="number"
              domain={[0, "dataMax"]}
              tickFormatter={formatUsd}
              tick={{ fontSize: 12, fill: "var(--ink-2)" }}
              axisLine={{ stroke: "var(--ink-3)" }}
              tickLine={false}
              label={{ value: "Company sale price", position: "insideBottom", offset: -4, fontSize: 12, fill: "var(--ink-3)" }}
              height={44}
            />
            <YAxis tickFormatter={fmt} domain={pct ? [0, 1] : undefined} tick={{ fontSize: 12, fill: "var(--ink-2)" }} axisLine={false} tickLine={false} width={56} />
            <Tooltip
              formatter={(v, name) => [fmt(Number(v)), name]}
              labelFormatter={(l) => `Sale price ${formatUsd(Number(l))}`}
              contentStyle={{ borderRadius: 16, border: "1px solid var(--line)", boxShadow: "var(--ol-shadow-lift, var(--shadow-2))", fontSize: 13 }}
            />
            {crossoverExit ? (
              <ReferenceLine
                x={crossoverExit}
                stroke="var(--ink-3)"
                strokeDasharray="2 4"
                label={{ value: `Cross at ${formatUsd(crossoverExit)}`, position: "insideTopRight", fontSize: 12, fill: "var(--ink-2)" }}
              />
            ) : null}
            <Line
              type="linear"
              dataKey="a"
              name={a.name}
              stroke={SERIES_COLORS.a}
              strokeWidth={2.5}
              dot={{ r: 3.5 }}
              isAnimationActive={!reduced}
              animationDuration={1200}
              animationEasing="ease-out"
            />
            {inv && (
              <Line
                type="linear"
                dataKey="inv"
                name="Investor receives"
                stroke={SERIES_COLORS.b}
                strokeWidth={2.5}
                strokeDasharray="7 4"
                dot={{ r: 3.5, strokeWidth: 2, fill: "#fff" }}
                isAnimationActive={!reduced}
                animationDuration={1200}
                animationBegin={200}
                animationEasing="ease-out"
              />
            )}
            {b && (
              <Line
                type="linear"
                dataKey="b"
                name={b.name}
                stroke={SERIES_COLORS.b}
                strokeWidth={2.5}
                strokeDasharray="7 4"
                dot={{ r: 3.5, strokeWidth: 2, fill: "#fff" }}
                isAnimationActive={!reduced}
                animationDuration={900}
                animationBegin={150}
                animationEasing="ease-out"
              />
            )}
          </LineChart>
        </ResponsiveContainer>}
      </div>
      <figcaption className="mt-2 px-1 text-xs text-ink-3">{pct ? "How much of the sale price you keep after the investor is paid." : "Founder payout = sale price minus what the investor takes. Each point has a formula in the table below."}</figcaption>
    </figure>
  );
}
