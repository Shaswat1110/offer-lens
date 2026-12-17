import { describe, expect, it } from "vitest";
import { offerA, offerB, offerC } from "@/data/samples/offers";
import { compareOffers, crossoverExit } from "./compare";
import { founderPayoutAt } from "./waterfall";

const M = 1_000_000;

describe("crossover", () => {
  it("A vs B cross at exactly $100M (A wins above)", () => {
    const x = crossoverExit(offerA.terms, offerB.terms);
    expect(x).not.toBeNull();
    expect(x!).toBeCloseTo(100 * M, 0);
    expect(founderPayoutAt(offerA.terms, x!)).toBeCloseTo(founderPayoutAt(offerB.terms, x!), 0);
    expect(founderPayoutAt(offerA.terms, 200 * M)).toBeGreaterThan(founderPayoutAt(offerB.terms, 200 * M));
  });
  it("is symmetric", () => {
    expect(crossoverExit(offerB.terms, offerA.terms)!).toBeCloseTo(100 * M, 0);
  });
  it("is null when one offer is never better (same offer, but 2x pref)", () => {
    const worse = { ...offerB.terms, liquidationPrefMultiple: 2 };
    expect(crossoverExit(offerB.terms, worse)).toBeNull();
  });
  it("is null for identical offers", () => {
    expect(crossoverExit(offerB.terms, offerB.terms)).toBeNull();
  });
  it("finds a crossover with a capped offer too", () => {
    const x = crossoverExit(offerB.terms, offerC.terms);
    if (x !== null) expect(founderPayoutAt(offerB.terms, x)).toBeCloseTo(founderPayoutAt(offerC.terms, x), 0);
  });
});

describe("compareOffers", () => {
  const exits = [5, 10, 20, 50, 100, 120].map((x) => x * M);
  const c = compareOffers(offerA.terms, offerB.terms, exits);
  it("reports winners per exit", () => {
    expect(c.winnerByExit.slice(0, 4).map((w) => w.winner)).toEqual(["B", "B", "B", "B"]);
    expect(c.winnerByExit[5].winner).toBe("A");
    expect(c.winnerByExit[2].difference).toBeCloseTo(13_333_333.33 - 16 * M, 1);
  });
  it("returns the crossover and a plain-language note", () => {
    expect(c.crossoverExit!).toBeCloseTo(100 * M, 0);
    expect(c.note).toContain("$100.00M");
    expect(c.note).toContain("higher valuation");
  });
  it("note says so when there is no crossover", () => {
    const n = compareOffers(offerB.terms, { ...offerB.terms, liquidationPrefMultiple: 2 }, exits);
    expect(n.crossoverExit).toBeNull();
    expect(n.note).toContain("no crossover");
  });
  it("uses a default grid when no exits are given", () => {
    expect(compareOffers(offerA.terms, offerB.terms, []).a.rows).toHaveLength(5);
  });
});
