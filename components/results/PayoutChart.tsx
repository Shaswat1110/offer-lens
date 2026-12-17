"use client";

import { useSyncExternalStore } from "react";
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PayoutResult } from "@/lib/types";
import { formatUsd } from "@/lib/exports/format";
import { mergeSeries } from "./compare";

// Okabe-Ito blue and vermillion: distinguishable for the common kinds of color blindness.
// Lines also differ by dash and marker shape, so color is never the only cue.
export const SERIES_COLORS = { a: "#0072B2", b: "#D55E00" } as const;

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
};

export function PayoutChart({ a, b, crossoverExit, height = 340 }: Props) {
  const reduced = useReducedMotion();
  const data = mergeSeries(a.result, b?.result);
  const last = data[data.length - 1];
  const summary =
    `Line chart of founder payout against company sale price, from ${formatUsd(data[0].exit)} to ${formatUsd(last.exit)}. ` +
    `${a.name} pays the founder ${formatUsd(last.a)} at ${formatUsd(last.exit)}.` +
    (b ? ` ${b.name} pays ${formatUsd(last.b ?? 0)}.` : "") +
    (crossoverExit ? ` The two lines cross at about ${formatUsd(crossoverExit)}.` : "") +
    " A table with every value follows the chart.";

  return (
    <figure className="m-0">
      <div role="img" aria-label={summary} style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
          <LineChart data={data} margin={{ top: 12, right: 16, bottom: 8, left: 0 }} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} />
            <XAxis
              dataKey="exit"
              type="number"
              domain={[0, "dataMax"]}
              tickFormatter={formatUsd}
              tick={{ fontSize: 12, fill: "currentColor" }}
              label={{ value: "Company sale price", position: "insideBottom", offset: -4, fontSize: 12, fill: "currentColor" }}
              height={44}
            />
            <YAxis tickFormatter={formatUsd} tick={{ fontSize: 12, fill: "currentColor" }} width={56} />
            <Tooltip
              formatter={(v, name) => [formatUsd(Number(v)), name]}
              labelFormatter={(l) => `Sale price ${formatUsd(Number(l))}`}
              contentStyle={{ borderRadius: 8, fontSize: 12 }}
            />
            <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} />
            {crossoverExit ? (
              <ReferenceLine
                x={crossoverExit}
                stroke="currentColor"
                strokeDasharray="2 4"
                label={{ value: `Cross at ${formatUsd(crossoverExit)}`, position: "insideTopRight", fontSize: 12, fill: "currentColor" }}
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
              animationDuration={900}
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
      <figcaption className="mt-1 text-xs text-zinc-500">Founder payout = sale price minus what the investor takes. Each point has a formula in the table below.</figcaption>
    </figure>
  );
}
