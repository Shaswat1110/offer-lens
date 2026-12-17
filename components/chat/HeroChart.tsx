"use client";
import { useMemo } from "react";
import { offerA, offerB } from "@/data/samples/offers";
import { crossoverExit } from "@/lib/payout/compare";
import { computePayout } from "@/lib/payout/waterfall";
import { formatUsd } from "@/lib/exports/format";
import { useMounted } from "./useMounted";
import { PayoutChart } from "@/components/results/PayoutChart";

const EXITS = [5e6, 10e6, 20e6, 30e6, 50e6, 75e6, 100e6, 150e6, 200e6];


/** Home page proof: two invented offers, real lib/payout math. */
export function HeroChart() {
  const { a, b, cross } = useMemo(
    () => ({
      a: { name: "Offer A: $10M valuation, 2x participating", result: computePayout(offerA.terms, EXITS) },
      b: { name: "Offer B: $8M valuation, plain 1x", result: computePayout(offerB.terms, EXITS) },
      cross: crossoverExit(offerA.terms, offerB.terms),
    }),
    [],
  );
  const mounted = useMounted();
  return (
    <div>
      {mounted ? <PayoutChart a={a} b={b} crossoverExit={cross} height={300} metric="pct" /> : <div style={{ height: 300 }} aria-hidden />}
      {cross && (
        <p className="mt-4 rounded-lg bg-soft px-4 py-3 text-sm text-ink-2">
          Offer A has the bigger valuation, but it is the worse deal for you in every sale up to{" "}
          <strong className="font-semibold text-ink">{formatUsd(cross)}</strong>. Its 2x participating preference takes the investor&apos;s money out first, then a share again.
        </p>
      )}
    </div>
  );
}
