import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SAMPLE_TERM_SHEET } from "@/lib/flow/sample";
import { classifyOffer, looksLikeOffer } from "./offerDetect";

const SHORT_OFFER = "Series A: investor puts in $2M at $8M pre-money, 1x non-participating liquidation preference, 10% option pool.";
const RECIPE = "Pancakes: mix 200g flour, 2 eggs and 300ml milk. Heat a pan, pour a ladle of batter, and flip when bubbles show. Serve with maple syrup and butter. Makes about 8 pancakes for 4 people, ready in 20 minutes.";
const SAFE = "SAFE (Simple Agreement for Future Equity). The investor will pay a purchase amount of $250,000 to the company. Valuation cap: $5,000,000 post-money. Discount rate: 20%. On a priced round the SAFE converts into preferred stock.";
const LONG_NON_OFFER = Array.from({ length: 400 }, (_, i) => `Today I walked ${i} blocks to the market and talked about the weather with a friendly neighbour.`).join(" ");
const FRENCH_OFFER = "Lettre d'intention: l'investisseur apporte 2 000 000 € sur une valorisation pré-money de 8 000 000 €. Préférence de liquidation 1x non participante. Le conseil d'administration compte 3 membres.";
const FRENCH_TALK = "Bonjour, je voudrais savoir comment préparer ma présentation pour demain matin, merci beaucoup pour votre aide.";

describe("offer detector: not an offer", () => {
  const cases: [string, string][] = [
    ["empty", ""],
    ["spaces only", "   \n\t  "],
    ["emoji only", "🚀🔥🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂"],
    ["greeting", "hi"],
    ["greeting with name", "Hello Offer Lens, how are you today?"],
    ["problem statement", "I have a problem with my investor and I do not know what to do."],
    ["gibberish", "asdkjh qweoiu zxcmnb poiuyt lkjhgf mnbvcx qwerty asdfgh"],
    ["recipe", RECIPE],
    ["very long non-offer", LONG_NON_OFFER],
    ["another language, talk", FRENCH_TALK],
    ["question with deal words", "What is a 2x liquidation preference and why does it matter at $10M pre-money?"],
    ["only numbers", "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20"],
    ["one money amount", "I need to raise $2M next year, any tips on how to start my fundraising?"],
    ["off-topic code", "Write a python function that sorts a list of numbers in descending order please."],
  ];
  it.each(cases)("%s", (_n, text) => expect(looksLikeOffer(text)).toBe(false));
});

describe("offer detector: is an offer", () => {
  const cases: [string, string][] = [
    ["short real offer", SHORT_OFFER],
    ["built-in sample", SAMPLE_TERM_SHEET],
    ["a SAFE", SAFE],
    ["offer with greeting on top", `Hi there! Quick one, please check this:\n\n${SHORT_OFFER}`],
    ["offer in French", FRENCH_OFFER],
    ["very long real offer", `${LONG_NON_OFFER}\n\n${SAMPLE_TERM_SHEET}`],
    ["shouting", SHORT_OFFER.toUpperCase()],
  ];
  it.each(cases)("%s", (_n, text) => expect(looksLikeOffer(text)).toBe(true));

  it("all sample files in data/samples", () => {
    const dir = path.join(process.cwd(), "data", "samples");
    const files = readdirSync(dir).filter((f) => f.endsWith(".txt"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(looksLikeOffer(readFileSync(path.join(dir, f), "utf8")), f).toBe(true);
  });
});

describe("classifyOffer details", () => {
  it("never throws on odd input", () => {
    for (const v of [undefined as unknown as string, null as unknown as string, "\u0000\u0001", "a".repeat(100_000)]) expect(() => classifyOffer(v)).not.toThrow();
  });
  it("length alone does not make an offer", () => {
    expect(classifyOffer(LONG_NON_OFFER).cues).toBe(0);
  });
});
