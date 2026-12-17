import { describe, expect, it } from "vitest";
import { offerA, offerB } from "@/data/samples/offers";
import { sensitivity, walkAway } from "./solver";
import { founderPayoutAt } from "./waterfall";

const M = 1_000_000;
const A = offerA.terms;

describe("sensitivity", () => {
  const levers = sensitivity(A, [20 * M, 50 * M]);
  it("ranks by average founder gain: participation > pref > valuation > anti-dilution", () => {
    expect(levers.map((l) => l.kind)).toEqual(["participation", "pref", "valuation", "antiDilution"]);
  });
  it("records hand-computed gains at $20M", () => {
    const by = Object.fromEntries(levers.map((l) => [l.kind, l]));
    expect(by.participation.founderGainAtExit[20 * M]).toBeCloseTo(16 * M - 13_333_333.33, 1); // 2.667M
    expect(by.pref.founderGainAtExit[20 * M]).toBeCloseTo(15 * M - 13_333_333.33, 1); // 1.667M
    expect(by.antiDilution.founderGainAtExit[20 * M]).toBe(0);
  });
  it("only offers changes that are currently unfavourable", () => {
    expect(sensitivity(offerB.terms, [20 * M]).map((l) => l.kind)).toEqual(["valuation"]);
  });
});

describe("walk-away", () => {
  const w = walkAway(A, { exit: 20 * M, founderPayout: 16 * M }, [50 * M]); // "match Offer B at $20M"
  const by = Object.fromEntries(w.levers.map((l) => [l.kind, l]));
  it("is feasible and reports the gap", () => {
    expect(w.feasible).toBe(true);
    expect(w.currentFounderPayout).toBeCloseTo(13_333_333.33, 1);
    expect(w.gap).toBeCloseTo(2_666_666.67, 1);
  });
  it("classifies levers", () => {
    expect(by.participation.verdict).toBe("must-have");
    expect(by.antiDilution.verdict).toBe("must-have"); // full ratchet: cost not in dollars
    expect(by.pref.verdict).toBe("nice-to-have");
    expect(by.valuation.verdict).toBe("can-give-up");
  });
  it("participation alone can reach the target, pref alone cannot", () => {
    expect(by.participation.meetsTargetAlone).toBe(true);
    expect(by.pref.meetsTargetAlone).toBe(false);
    expect(by.pref.change).toContain("not enough alone");
  });
  it("must-haves come first", () => {
    expect(w.levers[0].verdict).toBe("must-have");
    expect(w.levers[w.levers.length - 1].verdict).toBe("can-give-up");
  });
  it("finds the least change per term (target $14M at $20M)", () => {
    const r = walkAway(A, { exit: 20 * M, founderPayout: 14 * M });
    const l = Object.fromEntries(r.levers.map((x) => [x.kind, x]));
    expect(l.pref.minimalTerms!.liquidationPrefMultiple).toBeCloseTo(1.6, 6); // 3.333 + 5/6*P = 6 -> P = 3.2M
    expect(l.valuation.minimalTerms!.preMoneyValuation).toBeCloseTo(14 * M, 0); // own = 2/16
    for (const k of ["pref", "valuation", "participation"] as const) {
      expect(founderPayoutAt(l[k].minimalTerms!, 20 * M)).toBeGreaterThanOrEqual(14 * M - 1e-3);
    }
  });
  it("says so when the target is already met", () => {
    const r = walkAway(offerB.terms, { exit: 20 * M, founderPayout: 10 * M });
    expect(r.gap).toBe(0);
    expect(r.summary).toContain("already");
  });
  it("is infeasible when the target is out of reach", () => {
    const r = walkAway(A, { exit: 20 * M, founderPayout: 25 * M });
    expect(r.feasible).toBe(false);
    expect(r.levers.some((l) => l.verdict === "must-have" && l.kind !== "antiDilution")).toBe(false);
    expect(r.summary).toContain("out of reach");
  });
});
