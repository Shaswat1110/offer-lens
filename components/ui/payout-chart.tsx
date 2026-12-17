"use client";
import { useMemo, useSyncExternalStore } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Draft numbers only. Real math lives in lib/payout (another session).
// A: $2M at $10M pre, 1x non-participating. B: $2M at $14M pre, 2x participating.
const founderA = (x: number) => x - Math.max(2, (2 / 12) * x);
const founderB = (x: number) => x - (Math.min(x, 4) + 0.125 * Math.max(0, x - 4));

const data = Array.from({ length: 31 }, (_, i) => {
  const x = i;
  return { exit: x, a: +founderA(x).toFixed(2), b: +founderB(x).toFixed(2) };
});
// B only overtakes A above an $84M sale (off this chart on purpose).

const RM = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
  const m = matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

const usd = (v: number) => `$${v}M`;

export function PayoutChart({ height = 300, dim = false }: { height?: number; dim?: boolean }) {
  const animate = useSyncExternalStore(subscribeMotion, () => !matchMedia(RM).matches, () => true);
  const domain = useMemo(() => [0, 30] as [number, number], []);

  return (
    <div className={`transition-opacity duration-500 ${dim ? "opacity-40" : ""}`}>
      <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
        <li className="flex items-center gap-2"><span className="h-0.5 w-5 rounded bg-accent" />Offer A · $10M valuation</li>
        <li className="flex items-center gap-2"><span className="h-0 w-5 border-t-2 border-dashed border-bad" />Offer B · $14M valuation</li>
      </ul>
      <div style={{ height }} role="img"
        aria-label="Founder payout at different sale prices. The higher valuation offer pays the founder less until a sale above 84 million dollars.">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="gA" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="exit" type="number" domain={domain} ticks={[0, 10, 20, 30]} tickFormatter={usd}
            tick={{ fill: "var(--ink-3)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 25]} ticks={[0, 5, 10, 15, 20, 25]} tickFormatter={usd} tick={{ fill: "var(--ink-3)", fontSize: 12 }} axisLine={false} tickLine={false} width={52} />
          <Tooltip
            formatter={(v, n) => [`$${Number(v).toFixed(1)}M`, n === "a" ? "Offer A · $10M valuation" : "Offer B · $14M valuation"]}
            labelFormatter={(l) => `Company sells for $${l}M`}
            contentStyle={{ borderRadius: 10, border: "1px solid var(--line)", boxShadow: "var(--shadow-2)", fontSize: 13 }}
          />
          <Area type="linear" dataKey="a" stroke="var(--accent)" strokeWidth={2.5} fill="url(#gA)"
            isAnimationActive={animate} animationDuration={1400} animationEasing="ease-out" dot={false} />
          <Area type="linear" dataKey="b" stroke="var(--bad)" strokeWidth={2.5} strokeDasharray="5 4" fill="none"
            isAnimationActive={animate} animationDuration={1400} animationBegin={250} animationEasing="ease-out" dot={false} />
          <ReferenceDot x={12} y={founderB(12)} r={5} fill="var(--surface)" stroke="var(--bad)" strokeWidth={2} label={{ value: "B pays you $3M less", position: "bottom", fill: "var(--bad)", fontSize: 12 }} />
        </AreaChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}
