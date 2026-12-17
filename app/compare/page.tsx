"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { compareOffers } from "@/components/results/compare";
import { FormulaPanel } from "@/components/results/FormulaPanel";
import type { SavedOffer } from "@/components/results/fixtures";
import { localOfferStore } from "@/components/results/offerStore";
import { PageShell } from "@/components/results/PageShell";
import { PayoutChart, SERIES_COLORS } from "@/components/results/PayoutChart";
import { PayoutTable } from "@/components/results/PayoutTable";
import { Card, primaryBtn } from "@/components/results/Section";

const selectCls =
  "h-10 w-full rounded-lg border border-zinc-300 bg-transparent px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700 dark:bg-zinc-950";

export default function ComparePage() {
  const [offers, setOffers] = useState<SavedOffer[] | null>(null);
  const [aId, setAId] = useState<string>("");
  const [bId, setBId] = useState<string>("");

  useEffect(() => {
    localOfferStore.list().then((list) => {
      setOffers(list);
      setAId(list[0]?.id ?? "");
      setBId(list[1]?.id ?? "");
    });
  }, []);

  const a = offers?.find((o) => o.id === aId);
  const b = offers?.find((o) => o.id === bId);
  const cmp = useMemo(() => (a && b && a.id !== b.id ? compareOffers(a, b) : null), [a, b]);

  return (
    <PageShell title="Compare two offers" intro="Pick two saved offers. The chart shows what you, the founder, would receive at each company sale price.">
      <Card>
        {offers === null ? (
          <p className="text-sm text-zinc-500">Loading saved offers...</p>
        ) : offers.length < 2 ? (
          <p className="text-sm">You need two saved offers to compare. Save another offer first.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                <span aria-hidden className="inline-block h-0.5 w-6" style={{ background: SERIES_COLORS.a }} /> Offer 1 (solid line)
              </span>
              <select className={selectCls} value={aId} onChange={(e) => setAId(e.target.value)}>
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                <span aria-hidden className="inline-block w-6 border-t-2 border-dashed" style={{ borderColor: SERIES_COLORS.b }} /> Offer 2 (dashed line)
              </span>
              <select className={selectCls} value={bId} onChange={(e) => setBId(e.target.value)}>
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </Card>

      {a && b && a.id === b.id && <p className="text-sm text-amber-700 dark:text-amber-400">Choose two different offers.</p>}

      {a && b && cmp && (
        <>
          <Card title="Which pays you more?">
            <p className="mb-4 text-base" aria-live="polite">{cmp.note}</p>
            <PayoutChart a={{ name: a.name, result: a.result }} b={{ name: b.name, result: b.result }} crossoverExit={cmp.crossoverExit} />
          </Card>
          <div className="grid gap-6 md:grid-cols-2">
            {[a, b].map((o) => (
              <Card key={o.id} title={o.name}>
                <PayoutTable result={o.result} caption={`Payout table for ${o.name}`} />
                <div className="mt-4">
                  <FormulaPanel result={o.result} />
                </div>
              </Card>
            ))}
          </div>
          <div className="flex justify-end">
            <Link href="/negotiate" className={primaryBtn}>Plan the negotiation</Link>
          </div>
        </>
      )}
    </PageShell>
  );
}
