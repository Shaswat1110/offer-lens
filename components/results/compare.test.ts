import { describe, expect, it } from "vitest";
import { compareOffers as chatCompare } from "@/lib/payout/compare";
import { Terms } from "@/lib/types";
import { compareOffers, founderAt } from "./compare";
import { offerB } from "./fixtures";

const offer = (name: string, o: Partial<Terms>) => ({ name, terms: Terms.parse({ investorName: name, investment: 2e6, preMoneyValuation: 8e6, optionPoolPct: 0.1, ...o }) });
const harbor = offer("Harbor", {});
const kestrel = offer("Kestrel", { preMoneyValuation: 10e6, liquidationPrefMultiple: 2, participation: "full" });

describe("compareOffers", () => {
  it("shows the same exact crossover as the chat", () => {
    const c = compareOffers(kestrel, harbor);
    expect(c.crossoverExit).toBeCloseTo(88e6, -2);
    expect(c.crossoverExit).toBe(chatCompare(kestrel.terms, harbor.terms, []).crossoverExit);
    expect(c.note).toContain("Harbor pays the founder more if the company sells for less than about $88M");
  });
  it("puts both offers on the same sale prices, with the crossover as a point", () => {
    const c = compareOffers(kestrel, harbor);
    expect(c.a.rows.map((r) => r.exit)).toEqual(c.b.rows.map((r) => r.exit));
    const i = c.a.rows.findIndex((r) => r.exit === c.crossoverExit);
    expect(c.a.rows[i].founderPayout).toBeCloseTo(c.b.rows[i].founderPayout, 0);
  });
  it("reports no crossover when one offer always pays at least as much", () => {
    const c = compareOffers(harbor, offer("Worse", { liquidationPrefMultiple: 2, participation: "full" }));
    expect(c.crossoverExit).toBeNull();
    expect(c.note).toContain("Harbor pays the founder more");
  });
  it("says so when two offers are the same", () => {
    expect(compareOffers(harbor, offer("Twin", {})).note).toContain("the same");
  });
  it("interpolates between rows", () => {
    const r = offerB.result;
    const mid = (r.rows[0].exit + r.rows[1].exit) / 2;
    expect(founderAt(r, mid)).toBeCloseTo((r.rows[0].founderPayout + r.rows[1].founderPayout) / 2, 2);
  });
});
