import { describe, expect, it } from "vitest";
import { founderPayoutAt } from "./payout/waterfall";
import { Terms } from "./types";
import { assessOffer, verdictPromptText } from "./verdict";

const terms = (o: Partial<Terms>) => Terms.parse({ investment: 2e6, preMoneyValuation: 8e6, optionPoolPct: 0.1, ...o });

describe("opinion on an offer", () => {
  it("a clean offer is fair", () => {
    const v = assessOffer(terms({}));
    expect(v.level).toBe("fair");
    expect(v.concerns).toEqual([]);
    expect(v.cost).toBeNull();
  });

  it("one aggressive term means negotiate", () => {
    const v = assessOffer(terms({ participation: "full" }));
    expect(v.level).toBe("negotiate");
    expect(v.next).toContain("non-participating shares");
  });

  it("a high valuation does not hide bad terms", () => {
    const v = assessOffer(terms({ preMoneyValuation: 10e6, liquidationPrefMultiple: 2, participation: "full" }));
    expect(v.level).toBe("stop");
    expect(v.headline).toContain("not sign");
    expect(v.concerns[0].text).toContain("2x liquidation preference");
    // cost = payout with standard terms minus payout with these terms, at the same sale price
    const t = terms({ preMoneyValuation: 10e6, liquidationPrefMultiple: 2, participation: "full" });
    expect(v.cost!.amount).toBe(Math.round(founderPayoutAt(terms({ preMoneyValuation: 10e6 }), 24e6) - founderPayoutAt(t, 24e6)));
    expect(v.cost!.sameAs!).toBeLessThan(10e6);
  });

  it("the equal valuation really pays the same with standard terms", () => {
    const t = terms({ preMoneyValuation: 10e6, liquidationPrefMultiple: 1, participation: "full" });
    const { exit, sameAs } = assessOffer(t).cost!;
    const a = founderPayoutAt(t, exit);
    const b = founderPayoutAt(terms({ preMoneyValuation: sameAs! }), exit);
    expect(Math.abs(a - b) / a).toBeLessThan(0.01); // rounded to the nearest $100K
  });

  it("investor board control and a full ratchet stop the deal", () => {
    expect(assessOffer(terms({ antiDilution: "full-ratchet", boardSeats: { founders: 1, investors: 3, independent: 1 } })).level).toBe("stop");
  });

  it("never praises or blames a term nobody stated", () => {
    const v = assessOffer(terms({}), new Set(["investment", "preMoneyValuation"]));
    expect(v.unknown).toEqual(["the liquidation preference", "participation", "anti-dilution", "board seats", "veto rights"]);
    expect(v.headline).toContain("key terms are missing");
    expect(v.good.join(" ")).not.toMatch(/broad-based|non-participating|preference/);
  });

  it("every label that comes from the norms table carries its source", () => {
    const v = assessOffer(terms({ liquidationPrefMultiple: 3, participation: "full", antiDilution: "full-ratchet", dividendPct: 8 }));
    for (const c of v.concerns.slice(0, 4)) expect(c.source?.source, c.text).toBeTruthy();
  });

  it("gives the chat the same opinion as plain text", () => {
    expect(verdictPromptText(terms({ liquidationPrefMultiple: 2, participation: "full" }))).toContain("I would not sign this as written");
  });
});
