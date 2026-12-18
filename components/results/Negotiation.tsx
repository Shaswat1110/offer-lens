"use client";

import type { Lever, PayoutResult } from "@/lib/types";
import { formatUsd } from "@/lib/exports/format";
import { founderAt } from "./compare";
import { Card } from "./Section";

const VERDICTS: { key: Lever["verdict"]; label: string; walkAwayLabel: string; badge: string }[] = [
  { key: "must-have", label: "Must have", walkAwayLabel: "Do not sign without", badge: "bg-good-soft text-good" },
  { key: "nice-to-have", label: "Nice to have", walkAwayLabel: "Ask for, then let go", badge: "bg-warn-soft text-warn" },
  { key: "can-give-up", label: "Can give up", walkAwayLabel: "Trade away", badge: "bg-soft text-ink-2" },
];

type Props = {
  baseline: PayoutResult; // the offer as written
  sensitivity: Lever[];
  walkAway: Lever[];
  exits: number[];
  selectedExit: number;
  onSelectExit: (exit: number) => void;
  /** Founder target in USD at the selected exit. null = not set. */
  target: number | null;
  onTargetChange: (usd: number | null) => void;
};

function LeverItem({ lever, exits, selectedExit, badge, badgeLabel }: { lever: Lever; exits: number[]; selectedExit: number; badge: string; badgeLabel: string }) {
  return (
    <li className="rounded-2xl border border-line bg-surface p-4 transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[var(--ol-shadow-card,0_6px_18px_rgb(0_0_0/0.08))] motion-reduce:transition-none motion-reduce:hover:transform-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{lever.term}</p>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge}`}>{badgeLabel}</span>
      </div>
      <p className="mt-0.5 text-sm text-ink-2">{lever.change}</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums" aria-label={`Founder gain from ${lever.term}`}>
        {exits.map((e) => {
          const g = lever.founderGainAtExit[e];
          return (
            <li key={e} className={e === selectedExit ? "font-semibold text-ink" : "text-ink-3"}>
              at {formatUsd(e)}: {g === undefined ? "n/a" : g === 0 ? "no change" : `+${formatUsd(g)}`}
            </li>
          );
        })}
      </ul>
    </li>
  );
}

export function Negotiation({ baseline, sensitivity, walkAway, exits, selectedExit, onSelectExit, target, onTargetChange }: Props) {
  const gainAt = (l: Lever) => l.founderGainAtExit[selectedExit] ?? 0;
  const ranked = [...sensitivity].sort((x, y) => gainAt(y) - gainAt(x));
  const current = founderAt(baseline, selectedExit);
  const gap = target === null ? null : target - current;
  const mustHaveGain = walkAway.filter((l) => l.verdict === "must-have").reduce((s, l) => s + gainAt(l), 0);
  const walkAwayGain = walkAway.reduce((s, l) => s + gainAt(l), 0);
  const verdictOf = (v: Lever["verdict"]) => VERDICTS.find((x) => x.key === v)!;

  return (
    <div className="space-y-6">
      <Card title="Your target">
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-sm">
            <span className="mb-1 block text-ink-2">Founder target, in $ millions</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              className="ol-field h-11 w-36 rounded-full border border-line-strong bg-transparent px-4 tabular-nums"
              value={target === null ? "" : target / 1e6}
              onChange={(e) => onTargetChange(e.target.value === "" ? null : Math.max(0, Number(e.target.value)) * 1e6)}
              placeholder="e.g. 45"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-ink-2">At a sale price of</span>
            <select
              className="ol-field h-11 rounded-full border border-line-strong bg-transparent px-4"
              value={selectedExit}
              onChange={(e) => onSelectExit(Number(e.target.value))}
            >
              {exits.map((e) => (
                <option key={e} value={e}>{formatUsd(e)}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-4 text-sm" aria-live="polite">
          The offer as written pays you <strong>{formatUsd(current)}</strong> at {formatUsd(selectedExit)}.
          {gap !== null && (
            gap > 0 ? (
              <>
                {" "}Gap = {formatUsd(target!)} - {formatUsd(current)} = <strong>{formatUsd(gap)}</strong>. The must-haves add {formatUsd(mustHaveGain)}
                {mustHaveGain >= gap ? ", which closes the gap." : `, leaving ${formatUsd(gap - mustHaveGain)} still open.`}
              </>
            ) : (
              <> That already meets your target.</>
            )
          )}
        </p>
      </Card>

      <Card title="What moves your payout most" aside={<span className="text-xs text-ink-3">Ranked by gain at {formatUsd(selectedExit)}</span>}>
        <ol className="space-y-3">
          {ranked.map((l) => {
            const v = verdictOf(l.verdict);
            return <LeverItem key={l.term} lever={l} exits={exits} selectedExit={selectedExit} badge={v.badge} badgeLabel={v.label} />;
          })}
        </ol>
      </Card>

      <Card title="Walk-away position" aside={<span className="text-xs text-ink-3">Total gain if all are won: {formatUsd(walkAwayGain)} at {formatUsd(selectedExit)}</span>}>
        {VERDICTS.map((v) => {
          const items = walkAway.filter((l) => l.verdict === v.key);
          if (items.length === 0) return null;
          return (
            <div key={v.key} className="mb-4 last:mb-0">
              <h3 className="mb-2 text-sm font-medium text-ink-2">{v.walkAwayLabel}</h3>
              <ul className="space-y-3">
                {items.map((l) => (
                  <LeverItem key={l.term} lever={l} exits={exits} selectedExit={selectedExit} badge={v.badge} badgeLabel={v.label} />
                ))}
              </ul>
            </div>
          );
        })}
      </Card>
    </div>
  );
}
