"use client";

import type { Lever, PayoutResult } from "@/lib/types";
import { formatUsd } from "@/lib/exports/format";
import { founderAt } from "./compare";
import { Card } from "./Section";

const VERDICTS: { key: Lever["verdict"]; label: string; walkAwayLabel: string; badge: string }[] = [
  { key: "must-have", label: "Must have", walkAwayLabel: "Do not sign without", badge: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" },
  { key: "nice-to-have", label: "Nice to have", walkAwayLabel: "Ask for, then let go", badge: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  { key: "can-give-up", label: "Can give up", walkAwayLabel: "Trade away", badge: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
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
    <li className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{lever.term}</p>
        <span className={`rounded-full px-2 py-0.5 text-xs ${badge}`}>{badgeLabel}</span>
      </div>
      <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{lever.change}</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums" aria-label={`Founder gain from ${lever.term}`}>
        {exits.map((e) => {
          const g = lever.founderGainAtExit[e];
          return (
            <li key={e} className={e === selectedExit ? "font-semibold text-zinc-950 dark:text-zinc-50" : "text-zinc-500"}>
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
            <span className="mb-1 block text-zinc-600 dark:text-zinc-400">Founder target, in $ millions</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              className="h-10 w-36 rounded-lg border border-zinc-300 bg-transparent px-3 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700"
              value={target === null ? "" : target / 1e6}
              onChange={(e) => onTargetChange(e.target.value === "" ? null : Math.max(0, Number(e.target.value)) * 1e6)}
              placeholder="e.g. 45"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-zinc-600 dark:text-zinc-400">At a sale price of</span>
            <select
              className="h-10 rounded-lg border border-zinc-300 bg-transparent px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-700 dark:bg-zinc-950"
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

      <Card title="What moves your payout most" aside={<span className="text-xs text-zinc-500">Ranked by gain at {formatUsd(selectedExit)}</span>}>
        <ol className="space-y-3">
          {ranked.map((l) => {
            const v = verdictOf(l.verdict);
            return <LeverItem key={l.term} lever={l} exits={exits} selectedExit={selectedExit} badge={v.badge} badgeLabel={v.label} />;
          })}
        </ol>
      </Card>

      <Card title="Walk-away position" aside={<span className="text-xs text-zinc-500">Total gain if all are won: {formatUsd(walkAwayGain)} at {formatUsd(selectedExit)}</span>}>
        {VERDICTS.map((v) => {
          const items = walkAway.filter((l) => l.verdict === v.key);
          if (items.length === 0) return null;
          return (
            <div key={v.key} className="mb-4 last:mb-0">
              <h3 className="mb-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">{v.walkAwayLabel}</h3>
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
