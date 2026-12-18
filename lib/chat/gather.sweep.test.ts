import { expect, it } from "vitest";
import { EMPTY_GATHER, mergeDetails, parseDetails } from "./gather";

// The same offer in many wordings. Read by code only, so it holds when the free AI is busy.
const money = { "$2M": 2e6, "2 million": 2e6, "750k": 75e4, "$1,500,000": 15e5, "3m": 3e6 };
const valuation = { "$8M": 8e6, "10 million": 1e7, "$12,000,000": 12e6, "6m": 6e6 };
const wording = [
  (i: string, p: string) => `they offer ${i} at ${p} pre-money`,
  (i: string, p: string) => `investing ${i} on a ${p} pre`,
  (i: string, p: string) => `pre-money is ${p}, investment is ${i}`,
  (i: string, p: string) => `${i} at a ${p} valuation`,
  (i: string, p: string) => `The investor puts in ${i}. Valuation: ${p} pre-money`,
  (i: string, p: string) => `a check of ${i}, valued at ${p}`,
  (i: string, p: string) => `they want to put ${i} into my startup at ${p} pre`,
  (i: string, p: string) => `valuation ${p} and they give ${i}`,
];
const rest: [string, Record<string, unknown>][] = [
  ["", {}],
  [", 1x non-participating, 10% pool", { liquidationPrefMultiple: 1, participation: "none", optionPoolPct: 0.1 }],
  [", 2x fully participating and no option pool", { liquidationPrefMultiple: 2, participation: "full", optionPoolPct: 0 }],
  [". 1.5x preference, participating capped at 3x, 15% ESOP", { liquidationPrefMultiple: 1.5, participation: "capped", capMultiple: 3, optionPoolPct: 0.15 }],
];

it("reads 640 wordings of an offer exactly", () => {
  const wrong: string[] = [];
  let n = 0;
  for (const [i, iv] of Object.entries(money))
    for (const [p, pv] of Object.entries(valuation))
      for (const f of wording)
        for (const [t, more] of rest) {
          n++;
          const text = f(i, p) + t;
          const got = Object.fromEntries(Object.entries(mergeDetails(EMPTY_GATHER, parseDetails(text)).fields).map(([k, x]) => [k, x!.value]));
          const want = { investment: iv, preMoneyValuation: pv, ...more };
          if (JSON.stringify(Object.entries(got).sort()) !== JSON.stringify(Object.entries(want).sort())) wrong.push(text);
        }
  expect(n).toBe(640);
  expect(wrong).toEqual([]);
});
