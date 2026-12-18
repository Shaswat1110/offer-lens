"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ExportLinks } from "@/components/results/ExportLinks";
import { FormulaPanel } from "@/components/results/FormulaPanel";
import { Negotiation } from "@/components/results/Negotiation";
import { chatNegotiationSource, type NegotiationData } from "@/components/results/negotiationSource";
import { PageShell } from "@/components/results/PageShell";
import { PayoutChart } from "@/components/results/PayoutChart";
import { Card, primaryBtn } from "@/components/results/Section";
import { buildBriefMarkdown, downloadText, type BriefInput } from "@/lib/exports";

export default function NegotiatePage() {
  const userId = useAuth().user?.id;
  const [data, setData] = useState<NegotiationData | null | undefined>(undefined);
  const [exit, setExit] = useState<number>(0);
  const [target, setTarget] = useState<number | null>(null);

  useEffect(() => {
    chatNegotiationSource.load().then((d) => {
      setData(d);
      if (d) setExit(d.exits[Math.floor(d.exits.length / 2)]);
    });
  }, [userId]);

  if (data === undefined) {
    return <PageShell title="Negotiation plan"><p className="text-sm text-ink-3">Loading...</p></PageShell>;
  }
  if (data === null) {
    return (
      <PageShell title="Negotiation plan">
        <p className="text-sm text-ink-2">No offer to negotiate yet. <Link className="underline" href="/">Read an offer first</Link>, approve its terms, then come back.</p>
      </PageShell>
    );
  }

  const brief: BriefInput = {
    offerName: data.offer.name,
    terms: data.offer.terms,
    result: data.offer.result,
    sensitivity: [...data.sensitivity].sort((x, y) => (y.founderGainAtExit[exit] ?? 0) - (x.founderGainAtExit[exit] ?? 0)),
    walkAway: data.walkAway,
    exits: data.exits,
    founderTarget: target ?? undefined,
    targetExit: target === null ? undefined : exit,
    decisionLog: data.decisionLog,
    generatedOn: new Date().toISOString().slice(0, 10),
  };
  const slug = data.offer.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return (
    <PageShell title="Negotiation plan" intro={`What to ask ${data.offer.terms.investorName === "Investor" ? "the investor" : data.offer.terms.investorName} for, what to hold firm on, and what you can trade away.`}>
      <Card title="Your payout today">
        <PayoutChart a={{ name: data.offer.name, result: data.offer.result }} height={260} />
        <div className="mt-3">
          <FormulaPanel result={data.offer.result} />
        </div>
      </Card>
      <Negotiation
        baseline={data.offer.result}
        sensitivity={data.sensitivity}
        walkAway={data.walkAway}
        exits={data.exits}
        selectedExit={exit}
        onSelectExit={setExit}
        target={target}
        onTargetChange={setTarget}
      />
      <Card title="Take it with you">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <ExportLinks brief={brief} offerId={data.offer.id} hideMarkdown />
          <button type="button" className={primaryBtn} onClick={() => downloadText(`${slug}-brief.md`, "text/markdown", buildBriefMarkdown(brief))}>
            Download negotiation brief
          </button>
        </div>
      </Card>
    </PageShell>
  );
}
