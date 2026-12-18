import { describe, expect, it } from "vitest";
import { createState, decisionLog, reduce, validateDraft } from "@/lib/flow/machine";
import type { FieldKey, FlowState } from "@/lib/flow/types";
import { addAiReading, isApprove, isFinish, isLesson, isQuestion, isSkip, parseDetails, toExtraction, wantsToStart, worthAiReading, type Parsed } from "./gather";

const at = "2026-12-18T12:00:00.000Z";
const values = (p: Parsed) => Object.fromEntries(Object.entries(p.fields).map(([k, f]) => [k, f!.value]));
const read = (t: string, asked?: FieldKey) => values(parseDetails(t, asked));
const turn = (s: FlowState, text: string): FlowState => {
  const none: Parsed = { fields: {}, hints: {} };
  if (isSkip(text)) return reduce(s, { type: "GATHER", text, details: none, intent: "skip", at });
  if (isFinish(text)) return reduce(s, { type: "GATHER", text, details: none, intent: "finish", at });
  return reduce(s, { type: "GATHER", text, details: parseDetails(text, s.gather?.asked), intent: "details", at });
};
const last = (s: FlowState) => s.messages[s.messages.length - 1];

describe("reads details from normal sentences", () => {
  const cases: [string, Record<string, unknown>][] = [
    ["They want to invest $2M at $8M pre-money, 1x non-participating, 10% option pool", { investment: 2e6, preMoneyValuation: 8e6, liquidationPrefMultiple: 1, participation: "none", optionPoolPct: 0.1 }],
    ["investor puts in 3 million on 12 million pre, 2x participating with no cap", { investment: 3e6, preMoneyValuation: 12e6, liquidationPrefMultiple: 2, participation: "full" }],
    ["2m at 10m", { investment: 2e6, preMoneyValuation: 10e6 }],
    ["pre-money valuation is $10,000,000 and the investment is $2,000,000", { investment: 2e6, preMoneyValuation: 10e6 }],
    ["1.5x participating capped at 3x", { liquidationPrefMultiple: 1.5, participation: "capped", capMultiple: 3 }],
    ["1x liquidation preference, participating up to 3x", { liquidationPrefMultiple: 1, participation: "capped", capMultiple: 3 }],
    ["full ratchet, board is 2 founders, 1 investor and 1 independent", { antiDilution: "full-ratchet", boardSeats: { founders: 2, investors: 1, independent: 1 } }],
    ["broad-based weighted average, no option pool, no dividends", { antiDilution: "broad", optionPoolPct: 0, dividendPct: 0 }],
    ["Offer from Alder Row Capital, they offer 500k at 4.5m pre. expires January 15, 2027", { investorName: "Alder Row Capital", investment: 5e5, preMoneyValuation: 4.5e6, expiryDate: "2027-01-15" }],
    ["8% dividend and a 15% ESOP included in the pre-money", { dividendPct: 8, optionPoolPct: 0.15, optionPoolInPreMoney: true }],
    ["veto over new shares, the budget and a sale of the company", { vetoRights: ["new shares", "the budget", "a sale of the company"] }],
  ];
  it.each(cases)("%s", (t, want) => expect(read(t)).toEqual(want));

  it("uses the question we asked to understand short answers", () => {
    expect(read("2M", "investment")).toEqual({ investment: 2e6 });
    expect(read("8 million", "preMoneyValuation")).toEqual({ preMoneyValuation: 8e6 });
    expect(read("1", "liquidationPrefMultiple")).toEqual({ liquidationPrefMultiple: 1 });
    expect(read("no", "participation")).toEqual({ participation: "none" });
    expect(read("Participating with a cap", "participation")).toEqual({ participation: "capped" });
    expect(read("3x cap", "capMultiple")).toMatchObject({ capMultiple: 3 });
    expect(read("12", "optionPoolPct")).toEqual({ optionPoolPct: 0.12 });
    expect(read("No pool", "optionPoolPct")).toEqual({ optionPoolPct: 0 });
  });

  it("does not read one detail as the answer to another", () => {
    expect(read("10% pool", "liquidationPrefMultiple")).toEqual({ optionPoolPct: 0.1 });
    expect(read("2x", "optionPoolPct")).toEqual({ liquidationPrefMultiple: 2 });
    expect(read("10% pool", "capMultiple")).toEqual({ optionPoolPct: 0.1 });
    expect(read("20% for 2m", "liquidationPrefMultiple")).toEqual({ investment: 2e6 });
    expect(read("10", "liquidationPrefMultiple")).toEqual({});
  });

  it("understands plain words without the AI", () => {
    expect(read("they get double their money back first and then share the rest with no cap")).toEqual({ liquidationPrefMultiple: 2, participation: "full" });
    expect(read("they want their money back first")).toEqual({ liquidationPrefMultiple: 1 });
    expect(read("twice their investment back, then they split what is left, up to 3x")).toEqual({ liquidationPrefMultiple: 2, participation: "capped", capMultiple: 3 });
    expect(read("they can double dip")).toEqual({ participation: "full" });
  });

  it("puts each amount in the right place", () => {
    expect(read("the fund wants to invest 750k, valuation cap 5m")).toEqual({ investment: 750e3, preMoneyValuation: 5e6 });
    expect(read("around 8 million i think", "preMoneyValuation")).toEqual({ preMoneyValuation: 8e6 });
    expect(read("I raised 1m last year and now they want to put 3m at 12m pre")).toEqual({ investment: 3e6, preMoneyValuation: 12e6 });
    expect(read("they take 2 board seats and we have 3")).toEqual({ boardSeats: { founders: 3, investors: 2, independent: 0 } });
  });

  it("does not guess the unit of a bare number, and asks instead", () => {
    const p = parseDetails("2", "investment");
    expect(p.fields.investment).toBeUndefined();
    expect(p.unclear).toContain("$2 million");
  });

  it("keeps the founder's own words as the quote, and flags an assumed pre-money", () => {
    const p = parseDetails("They offer 2m at a 10m valuation");
    expect(p.fields.investment?.quote).toBe("They offer 2m at a 10m valuation");
    expect(p.fields.preMoneyValuation).toMatchObject({ value: 10e6 });
    expect(p.fields.preMoneyValuation!.confidence).toBeLessThan(0.7);
  });

  it("ignores talk, revenue and sale prices", () => {
    for (const t of ["hello there", "we make $90k revenue a month", "I want to sell the company for $50M", "our burn is 80k", "thanks, that helps!"]) expect(read(t), t).toEqual({});
  });
});

describe("conversation: names what is missing, asks, then shows Checkpoint 1", () => {
  it("collects over several messages", () => {
    let s = turn(createState("a", at), "They want to invest $2M");
    expect(s.step).toBe("input");
    expect(last(s).text).toContain("Investment: **$2,000,000**");
    expect(last(s).text).toContain("Still missing: the valuation, the liquidation preference, participation and the option pool");
    s = turn(s, "10m pre-money, 2x");
    expect(last(s).text).toContain("Is it participating");
    expect(last(s).replies).toContain("Fully participating");
    s = turn(s, "Fully participating");
    s = turn(s, "10%");
    expect(s.step).toBe("checkpoint1");
    expect(last(s).card).toBe("terms");
    expect(s.draft).toMatchObject({ investment: 2e6, preMoneyValuation: 10e6, liquidationPrefMultiple: 2, participation: "full", optionPoolPct: 0.1 });
    expect(validateDraft(s.draft).ok).toBe(true);
    expect(s.terms).toBeUndefined(); // still needs the founder's approval
  });

  it("goes straight to Checkpoint 1 when one message has everything", () => {
    const s = turn(createState("b", at), "Invest $2M at $8M pre-money, 1x non-participating, 10% pool");
    expect(s.step).toBe("checkpoint1");
  });

  it("works out the valuation from a share or from post-money, in code", () => {
    let s = turn(createState("c", at), "they want 20% for 2m");
    expect(s.gather?.fields.preMoneyValuation?.value).toBe(8e6);
    expect(last(s).text).toContain("= $8,000,000");
    s = turn(createState("c2", at), "$10M post-money");
    expect(last(s).text).toContain("I need the investment");
    s = turn(s, "2m");
    expect(s.gather?.fields.preMoneyValuation?.value).toBe(8e6);
  });

  it("lets a later message correct an earlier one", () => {
    let s = turn(createState("d", at), "they invest $2M at $8M pre");
    s = turn(s, "sorry, the investment is $3M");
    expect(s.gather?.fields.investment?.value).toBe(3e6);
    expect(s.gather?.fields.preMoneyValuation?.value).toBe(8e6);
  });

  it("accepts I don't know for optional details and says what the math will use", () => {
    let s = turn(createState("e", at), "invest $2M at $8M pre-money");
    s = turn(s, "I don't know");
    expect(last(s).text).toContain("The math will use 1x");
    s = turn(s, "Skip the rest");
    expect(s.step).toBe("checkpoint1");
    expect(s.extraction?.fields.liquidationPrefMultiple).toMatchObject({ value: null });
    expect(s.extraction?.fields.liquidationPrefMultiple.note).toContain("don't know");
  });

  it("never skips the investment or the valuation", () => {
    let s = turn(createState("f", at), "1x non-participating, 10% pool");
    s = turn(s, "I don't know");
    expect(s.step).toBe("input");
    expect(last(s).text).toContain("I cannot work out your payout without");
    s = turn(s, "show me the chart");
    expect(s.step).toBe("input");
  });

  it("refuses shares that add up to more than 100%", () => {
    let s = turn(createState("i", at), "Invest $2M at $8M pre-money, 1x non-participating, 10% pool");
    s = reduce(s, { type: "CHAT_EDIT", text: "make the option pool 95%", details: parseDetails("make the option pool 95%"), at });
    expect(last(s).text).toContain("not possible");
    expect(reduce(s, { type: "APPROVE_TERMS", at })).toBe(s);
  });

  it("waits for the AI only when something may have been missed", () => {
    const worth = (t: string) => worthAiReading(t, parseDetails(t));
    expect(worth("hey so I just got an offer, they give 2m at 8m pre")).toBe(false);
    expect(worth("they give 2m at 8m pre and they want to see their cash again before anyone else, then half the board")).toBe(true);
  });

  it("applies a typed correction at Checkpoint 1 and logs it", () => {
    let s = turn(createState("g", at), "Invest $2M at $8M pre-money, 1x non-participating, 10% pool");
    s = reduce(s, { type: "CHAT_EDIT", text: "change the valuation to 9m pre-money", details: parseDetails("change the valuation to 9m pre-money"), at });
    expect(s.draft.preMoneyValuation).toBe(9e6);
    expect(s.step).toBe("checkpoint1");
    expect(decisionLog(s)).toHaveLength(1);
    const same = reduce(s, { type: "CHAT_EDIT", text: "9m pre-money", details: parseDetails("9m pre-money"), at });
    expect(same).toBe(s);
  });

  it("ignores details once the flow has moved on", () => {
    let s = turn(createState("h", at), "Invest $2M at $8M pre-money, 1x non-participating, 10% pool");
    s = reduce(s, { type: "APPROVE_TERMS", at });
    expect(reduce(s, { type: "GATHER", text: "5m", details: parseDetails("5m"), intent: "details", at })).toBe(s);
    expect(reduce(s, { type: "CHAT_EDIT", text: "5m pre", details: parseDetails("5m pre"), at })).toBe(s);
  });
});

describe("what a message wants", () => {
  it("tells lessons, questions, skips and approvals apart", () => {
    expect(isLesson("what is a 2x liquidation preference?")).toBe(true);
    expect(isQuestion("is 20% too much?")).toBe(true);
    expect(isQuestion("they offer 2m")).toBe(false);
    for (const t of ["idk", "I don't know", "not sure", "skip", "no idea"]) expect(isSkip(t), t).toBe(true);
    expect(isSkip("I don't know what participating means, can you explain it to me in detail?")).toBe(false);
    for (const t of ["approve", "Yes, approve", "looks good, approve", "I confirm"]) expect(isApprove(t), t).toBe(true);
    for (const t of ["should I approve?", "do not approve", "approve it only if the cap is removed"]) expect(isApprove(t), t).toBe(false);
    for (const t of ["I got an offer from an investor", "I don't have a term sheet file", "help me review my deal"]) expect(wantsToStart(t), t).toBe(true);
    for (const t of ["hi", "thanks"]) expect(wantsToStart(t), t).toBe(false);
  });

  it("an AI reading fills gaps but never overrides the founder's words", () => {
    const p = parseDetails("2m at 8m pre");
    const ai = toExtraction({ fields: { investment: { value: 5e6, quote: "2m", confidence: 1 }, participation: { value: "full", quote: "x", confidence: 0.8 } }, skipped: [], hints: {} }).fields;
    const m = addAiReading(p, ai);
    expect(m.fields.investment).toMatchObject({ value: 2e6, confidence: 0.5 });
    expect(m.fields.participation?.value).toBe("full");
  });
});
