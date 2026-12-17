"use client";

import { useSyncExternalStore } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PayoutResult } from "@/lib/types";
import { formatPct, formatUsd } from "@/lib/exports/format";
import { mergeSeries } from "./compare";

// Clay (vermillion family) and dusty blue, the same hue pair as Okabe-Ito vermillion and blue: distinguishable for the common kinds of color blindness.
// Lines also differ by dash and marker shape, so color is never the only cue.
export const SERIES_COLORS = { a: "#b8502a", b: "#3f6c99" } as const;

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
};

export function PayoutChart({ a, b, crossoverExit, height = 340, metric = "usd" }: Props) {
  const reduced = useReducedMotion();
  const pct = metric === "pct";
  const fmt = pct ? (v: number) => formatPct(v) : formatUsd;
  const data = pct
    ? a.result.rows.map((r, i) => ({ exit: r.exit, a: r.founderPct, ...(b ? { b: b.result.rows[i]?.founderPct ?? 0 } : {}) }))
    : mergeSeries(a.result, b?.result);
  const last = data[data.length - 1];
  const summary =
    `Line chart of founder payout against company sale price, from ${formatUsd(data[0].exit)} to ${formatUsd(last.exit)}. ` +
    `${a.name} ${pct ? "leaves the founder" : "pays the founder"} ${fmt(last.a)} at ${formatUsd(last.exit)}.` +
    (b ? ` ${b.name} ${pct ? "leaves" : "pays"} ${fmt(last.b ?? 0)}.` : "") +
    (crossoverExit ? ` The two lines cross at about ${formatUsd(crossoverExit)}.` : "") +
    " A table with every value follows the chart.";

  return (
    <figure className="m-0 text-ink-3">
      <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2" aria-hidden>
        <li className="flex items-center gap-2"><span className="h-0.5 w-5 rounded" style={{ background: SERIES_COLORS.a }} />{a.name}</li>
        {b && <li className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed" style={{ borderColor: SERIES_COLORS.b }} />{b.name}</li>}
      </ul>
      <div role="img" aria-label={summary} style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
          <LineChart data={data} margin={{ top: 12, right: 16, bottom: 8, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="exit"
              type="number"
              domain={[0, "dataMax"]}
              tickFormatter={formatUsd}
              tick={{ fontSize: 12, fill: "var(--ink-3)" }}
              axisLine={{ stroke: "var(--line-strong)" }}
              tickLine={false}
              label={{ value: "Company sale price", position: "insideBottom", offset: -4, fontSize: 12, fill: "var(--ink-3)" }}
              height={44}
            />
            <YAxis tickFormatter={fmt} domain={pct ? [0, 1] : undefined} tick={{ fontSize: 12, fill: "var(--ink-3)" }} axisLine={false} tickLine={false} width={56} />
            <Tooltip
              formatter={(v, name) => [fmt(Number(v)), name]}
              labelFormatter={(l) => `Sale price ${formatUsd(Number(l))}`}
              contentStyle={{ borderRadius: 10, border: "1px solid var(--line)", boxShadow: "var(--shadow-2)", fontSize: 13 }}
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
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-1 text-xs text-ink-3">{pct ? "Share of the sale price that reaches the founders after the investor is paid." : "Founder payout = sale price minus what the investor takes. Each point has a formula in the table below."}</figcaption>
    </figure>
  );
}
