// MOCKS. Replaced at merge by the real modules. See lib/flow/adapters.ts.
import type { Compare, ExtractionResult, Lever, PayoutResult, Terms } from "@/lib/types";
import { SAMPLE_TERM_SHEET } from "./sample";
import { formatMoney } from "./fields";

const EXITS = [10e6, 25e6, 50e6, 100e6, 250e6];

type F<T> = { value: T | null; quote: string | null; confidence: number; note?: string };
const f = <T,>(value: T | null, quote: string | null, confidence: number, note?: string): F<T> => ({ value, quote, confidence, ...(note ? { note } : {}) });

export async function mockExtract(text: string): Promise<ExtractionResult> {
  await delay(900);
  if (!text.trim()) throw new Error("The document is empty.");
  const isSample = text.trim() === SAMPLE_TERM_SHEET.trim();
  const q = (needle: string) => SAMPLE_TERM_SHEET.split("\n").find((l) => l.includes(needle)) ?? null;
  // Fixture: every input gets the sample's terms. The real adapter reads the actual text.
  return {
    source: isSample ? "saved" : "live",
    model: "mock-fixture",
    fields: {
      investorName: f("Northwind Ventures", q("Investor:"), 0.97),
      investment: f(3_000_000, q("will invest"), 0.98),
      preMoneyValuation: f(12_000_000, q("pre-money valuation"), 0.96),
      optionPoolPct: f(0.15, q("option pool"), 0.55, "The sentence says the pool is part of the valuation but is not clear on the base. Please check."),
      optionPoolInPreMoney: f(true, q("includes an option pool"), 0.82),
      liquidationPrefMultiple: f(2, q("Liquidation preference"), 0.95),
      participation: f("full", q("participate with common"), 0.9),
      capMultiple: f(null, null, 0.4, "No cap was mentioned."),
      antiDilution: f("full-ratchet", q("Anti-dilution"), 0.93),
      boardSeats: f({ founders: 2, investors: 2, independent: 1 }, q("Board:"), 0.88),
      vetoRights: f(["new share issues", "asset sales", "budgets", "hiring above $150,000 a year"], q("Investor consent"), 0.8),
      dividendPct: f(0.08, q("Dividend"), 0.9),
      expiryDate: f("2026-12-31", q("expires"), 0.94),
    },
  };
}

/** Very small payout model, enough to drive the UI. The math session owns the real one. */
export function mockPayout(t: Terms, exits: number[] = EXITS): PayoutResult {
  const post = t.preMoneyValuation + t.investment;
  const own = t.investment / post;
  const pref = t.liquidationPrefMultiple * t.investment;
  const rows = exits.map((exit) => {
    const asConverted = own * exit;
    let inv: number;
    let formula: string;
    if (t.participation === "none") {
      inv = Math.max(Math.min(pref, exit), asConverted);
      formula = `investor = max(min(${t.liquidationPrefMultiple}x x ${formatMoney(t.investment)}, exit), ${(own * 100).toFixed(1)}% x exit)`;
    } else {
      const part = Math.min(pref, exit) + own * Math.max(exit - pref, 0);
      const capped = t.participation === "capped" && t.capMultiple ? Math.min(part, t.capMultiple * t.investment) : part;
      inv = Math.max(capped, asConverted);
      formula = `investor = ${t.liquidationPrefMultiple}x preference + ${(own * 100).toFixed(1)}% x (exit - preference)`;
    }
    inv = Math.min(inv, exit);
    const founder = exit - inv;
    return { exit, investorPayout: inv, founderPayout: founder, founderPct: founder / exit, formula: `${formula} = ${formatMoney(inv)}; founders and others receive ${formatMoney(exit)} - ${formatMoney(inv)} = ${formatMoney(founder)}` };
  });
  return { postMoney: post, investorOwnership: own, rows, assumptions: ["MOCK MODEL: all remaining value goes to founders and other common holders.", "Option pool and later rounds are ignored in this preview."] };
}

export async function mockCompare(): Promise<Compare> {
  await delay(500);
  return { crossoverExit: null, note: "You have no saved offers to compare yet. Save this one to compare future offers." };
}

export async function mockLevers(t: Terms, base: PayoutResult): Promise<Lever[]> {
  await delay(700);
  const gain = (alt: Terms) => {
    const p = mockPayout(alt, base.rows.map((r) => r.exit));
    return Object.fromEntries(p.rows.map((r, i) => [r.exit, r.founderPayout - base.rows[i].founderPayout]));
  };
  const out: Omit<Lever, "verdict">[] = [];
  if (t.participation !== "none") out.push({ term: "Participation", change: `${t.liquidationPrefMultiple}x participating -> ${t.liquidationPrefMultiple}x non-participating`, founderGainAtExit: gain({ ...t, participation: "none" }) });
  if (t.liquidationPrefMultiple > 1) out.push({ term: "Liquidation preference", change: `${t.liquidationPrefMultiple}x -> 1x`, founderGainAtExit: gain({ ...t, liquidationPrefMultiple: 1 }) });
  if (t.antiDilution === "full-ratchet" || t.antiDilution === "narrow") out.push({ term: "Anti-dilution", change: `${t.antiDilution} -> broad-based weighted average`, founderGainAtExit: {} });
  if (t.boardSeats && t.boardSeats.investors >= t.boardSeats.founders) out.push({ term: "Board seats", change: "Founders keep a majority of board seats", founderGainAtExit: {} });
  if (t.vetoRights.length > 2) out.push({ term: "Veto rights", change: "Cut veto list to share issues and asset sales", founderGainAtExit: {} });
  return out.map((l, i) => ({ ...l, verdict: i === 0 ? "must-have" : i < 3 ? "nice-to-have" : "can-give-up" }));
}

export async function mockReadPdf(file: File): Promise<string> {
  if (file.type.startsWith("text/") || file.name.endsWith(".txt")) return file.text();
  throw new Error("PDF reading is not wired in this preview. Paste the text instead.");
}

export const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
