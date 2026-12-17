import { describe, expect, it } from "vitest";
import type { Terms } from "../types";
import { offerA, offerB } from "@/data/samples/offers";
import { computePayout, defaultExits, founderPayoutAt, splitAt, stakes } from "./waterfall";

const M = 1_000_000;
// $8M pre + $2M = $10M post, investor owns 20%.
const mk = (over: Partial<Terms> = {}): Terms => ({
  investorName: "T",
  investment: 2 * M,
  preMoneyValuation: 8 * M,
  optionPoolPct: 0,
  optionPoolInPreMoney: true,
  liquidationPrefMultiple: 1,
  participation: "none",
  antiDilution: "broad",
  vetoRights: [],
  dividendPct: 0,
  expiryDate: null,
  ...over,
});
const at = (t: Terms, exit: number) => splitAt(t, exit);

describe("post-money and default grid", () => {
  it("post = pre + investment, ownership = investment / post", () => {
    const r = computePayout(mk(), [20 * M]);
    expect(r.postMoney).toBe(10 * M);
    expect(r.investorOwnership).toBeCloseTo(0.2, 12);
  });
  it("default grid is 0.5x, 1x, 2x, 5x, 10x of post-money", () => {
    expect(defaultExits(mk())).toEqual([5 * M, 10 * M, 20 * M, 50 * M, 100 * M]);
    expect(computePayout(mk(), []).rows.map((r) => r.exit)).toEqual([5 * M, 10 * M, 20 * M, 50 * M, 100 * M]);
  });
});

describe("non-participating", () => {
  const t = mk();
  it("takes the preference when it is higher", () => {
    expect(at(t, 5 * M).investor).toBeCloseTo(2 * M, 6); // max(2, 1)
    expect(at(t, 5 * M).founders).toBeCloseTo(3 * M, 6);
  });
  it("converts when as-converted is higher", () => {
    expect(at(t, 20 * M).investor).toBeCloseTo(4 * M, 6);
    expect(at(t, 20 * M).founders).toBeCloseTo(16 * M, 6);
  });
  it("is indifferent at the conversion point ($10M)", () => {
    expect(at(t, 10 * M).investor).toBeCloseTo(2 * M, 6);
    expect(at(t, 10 * M).founders).toBeCloseTo(8 * M, 6);
  });
  it("exit below the preference: investor takes the whole exit", () => {
    expect(at(t, 1 * M).investor).toBe(1 * M);
    expect(at(t, 1 * M).founders).toBe(0);
  });
  it("2x preference", () => {
    const t2 = mk({ liquidationPrefMultiple: 2 });
    expect(at(t2, 10 * M).investor).toBeCloseTo(4 * M, 6); // max(4, 2)
    expect(at(t2, 10 * M).founders).toBeCloseTo(6 * M, 6);
  });
});

describe("full participating", () => {
  const t = mk({ participation: "full" });
  it("pref + ownership * (exit - pref)", () => {
    // 2 + 0.2 * 18 = 5.6
    expect(at(t, 20 * M).investor).toBeCloseTo(5.6 * M, 6);
    expect(at(t, 20 * M).founders).toBeCloseTo(14.4 * M, 6);
  });
  it("exit below the preference", () => {
    expect(at(t, 1 * M).investor).toBe(1 * M);
    expect(at(t, 1 * M).founders).toBe(0);
  });
  it("2x full participating, exit below 2x pref ($3M < $4M)", () => {
    const t2 = mk({ participation: "full", liquidationPrefMultiple: 2 });
    expect(at(t2, 3 * M).investor).toBe(3 * M);
    expect(at(t2, 3 * M).founders).toBe(0);
  });
});

describe("capped participating (1x pref, cap 2x = $4M, 20% owner)", () => {
  const t = mk({ participation: "capped", capMultiple: 2 });
  it("below the cap it participates", () => {
    expect(at(t, 10 * M).investor).toBeCloseTo(3.6 * M, 6); // 2 + 0.2*8
    expect(at(t, 10 * M).founders).toBeCloseTo(6.4 * M, 6);
  });
  it("exit exactly at the cap ($12M): total = $4M", () => {
    expect(at(t, 12 * M).investor).toBeCloseTo(4 * M, 6);
    expect(at(t, 12 * M).founders).toBeCloseTo(8 * M, 6);
  });
  it("above the cap but below conversion: stuck at the cap", () => {
    expect(at(t, 15 * M).investor).toBeCloseTo(4 * M, 6); // as-converted would be 3
    expect(at(t, 15 * M).founders).toBeCloseTo(11 * M, 6);
  });
  it("exactly where converting equals the cap ($20M)", () => {
    expect(at(t, 20 * M).investor).toBeCloseTo(4 * M, 6);
  });
  it("above that the investor converts", () => {
    expect(at(t, 30 * M).investor).toBeCloseTo(6 * M, 6);
    expect(at(t, 30 * M).founders).toBeCloseTo(24 * M, 6);
  });
  it("exit below the preference", () => {
    expect(at(t, 1 * M).investor).toBe(1 * M);
  });
  it("capped with no cap given behaves like full and says so", () => {
    const t2 = mk({ participation: "capped" });
    expect(at(t2, 20 * M).investor).toBeCloseTo(5.6 * M, 6);
    expect(computePayout(t2, [20 * M]).assumptions.join(" ")).toContain("no cap");
  });
});

describe("option pool (10% of post-money, non-participating, $20M exit)", () => {
  it("pool in pre-money comes out of founders only", () => {
    const t = mk({ optionPoolPct: 0.1, optionPoolInPreMoney: true });
    const s = stakes(t);
    expect(s.investor).toBeCloseTo(0.2, 12);
    expect(s.pool).toBeCloseTo(0.1, 12);
    expect(s.founders).toBeCloseTo(0.7, 12);
    // investor 4; common 16; founders 0.7/0.8 = 87.5% -> 14
    expect(at(t, 20 * M).founders).toBeCloseTo(14 * M, 6);
    expect(at(t, 20 * M).pool).toBeCloseTo(2 * M, 6);
  });
  it("pool on top dilutes everyone pro rata", () => {
    const t = mk({ optionPoolPct: 0.1, optionPoolInPreMoney: false });
    const s = stakes(t);
    expect(s.investor).toBeCloseTo(0.18, 12);
    expect(s.founders).toBeCloseTo(0.72, 12);
    // investor max(2, 3.6) = 3.6; common 16.4; founders 72/82 -> 14.4
    expect(at(t, 20 * M).investor).toBeCloseTo(3.6 * M, 6);
    expect(at(t, 20 * M).founders).toBeCloseTo(14.4 * M, 6);
  });
  it("investor + founders + pool always equals the exit", () => {
    for (const t of [mk({ optionPoolPct: 0.15 }), mk({ participation: "full", optionPoolPct: 0.1 })]) {
      for (const e of [1 * M, 5 * M, 20 * M, 90 * M]) {
        const r = at(t, e);
        expect(r.investor + r.founders + r.pool).toBeCloseTo(e, 4);
      }
    }
  });
});

describe("rows and formulas", () => {
  it("each row carries a formula with the real numbers", () => {
    const r = computePayout(offerB.terms, [20 * M]);
    expect(r.rows[0].formula).toContain("$20.00M");
    expect(r.rows[0].formula).toContain("20.00%");
    expect(r.rows[0].founderPct).toBeCloseTo(0.8, 12);
    expect(r.assumptions.length).toBeGreaterThan(3);
  });
});

describe("regression: higher valuation, worse deal", () => {
  const A = offerA.terms;
  const B = offerB.terms;
  it("hand check at a $20M exit: A pays founders $13.33M, B pays $16M", () => {
    expect(founderPayoutAt(A, 20 * M)).toBeCloseTo(13_333_333.33, 1);
    expect(founderPayoutAt(B, 20 * M)).toBeCloseTo(16 * M, 6);
  });
  it("founders get more under B at every realistic exit (up to $100M)", () => {
    for (const e of [1, 2, 3, 4, 5, 8, 10, 12, 15, 20, 30, 50, 75, 99].map((x) => x * M)) {
      expect(founderPayoutAt(B, e)).toBeGreaterThanOrEqual(founderPayoutAt(A, e) - 1e-6);
    }
    expect(founderPayoutAt(B, 5 * M)).toBeGreaterThan(founderPayoutAt(A, 5 * M));
  });
  it("sample A and B have no option pool", () => {
    expect(A.optionPoolPct).toBe(0);
    expect(B.optionPoolPct).toBe(0);
  });
});
