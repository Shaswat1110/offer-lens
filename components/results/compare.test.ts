import { describe, expect, it } from "vitest";
import { compareOffers, founderAt } from "./compare";
import { offerA, offerB } from "./fixtures";

describe("compareOffers", () => {
  it("finds the crossover where the founder payouts meet", () => {
    const c = compareOffers(offerA, offerB);
    expect(c.crossoverExit).not.toBeNull();
    expect(c.crossoverExit!).toBeCloseTo(50e6, -3);
    expect(c.note).toContain("Harbor Ventures");
    expect(c.note).toContain("$50M");
  });
  it("reports no crossover when one offer always pays more", () => {
    const c = compareOffers(offerB, { name: "Worse", result: { ...offerB.result, rows: offerB.result.rows.map((r) => ({ ...r, founderPayout: r.founderPayout - 1e6 })) } });
    expect(c.crossoverExit).toBeNull();
    expect(c.note).toContain("at every exit");
  });
  it("interpolates between rows", () => {
    const r = offerB.result;
    const mid = (r.rows[0].exit + r.rows[1].exit) / 2;
    expect(founderAt(r, mid)).toBeCloseTo((r.rows[0].founderPayout + r.rows[1].founderPayout) / 2, 2);
  });
});
