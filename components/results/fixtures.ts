/**
 * Fixtures shaped exactly like lib/types.ts so every page runs before the math session merges.
 * The numbers are produced by a tiny local generator. At merge, replace with lib/payout output.
 */
import type { Checkpoint, Lever, PayoutResult, PayoutRow, Terms } from "@/lib/types";
import { formatUsd } from "@/lib/exports/format";

export const FIXTURE_EXITS = [5e6, 10e6, 20e6, 30e6, 50e6, 75e6, 100e6, 150e6, 200e6];

export type SavedOffer = {
  id: string;
  name: string;
  savedAt: string; // ISO date
  terms: Terms;
  result: PayoutResult;
};

function rowFor(exit: number, investment: number, own: number, participating: boolean): PayoutRow {
  const pref = investment;
  const investorPayout = participating
    ? Math.min(exit, pref) + own * Math.max(0, exit - pref)
    : Math.min(exit, Math.max(pref, own * exit));
  const founderPayout = exit - investorPayout;
  const formula = participating
    ? `Investor = min(exit, ${formatUsd(pref)}) + ${(own * 100).toFixed(1)}% x (exit - ${formatUsd(pref)}); Founder = exit - Investor`
    : `Investor = max(${formatUsd(pref)}, ${(own * 100).toFixed(1)}% x exit); Founder = exit - Investor`;
  return { exit, investorPayout, founderPayout, founderPct: founderPayout / exit, formula };
}

function makeResult(preMoney: number, investment: number, participating: boolean): PayoutResult {
  const postMoney = preMoney + investment;
  const own = investment / postMoney;
  return {
    postMoney,
    investorOwnership: own,
    rows: FIXTURE_EXITS.map((e) => rowFor(e, investment, own, participating)),
    assumptions: [
      "Post-money = pre-money + investment.",
      "All shares not held by the investor are treated as founder shares (fixture simplification).",
      participating ? "1x participating preference, uncapped." : "1x non-participating preference: investor takes the larger of its preference or its share.",
    ],
  };
}

const baseTerms: Terms = {
  investorName: "Investor",
  investment: 2e6,
  preMoneyValuation: 10e6,
  optionPoolPct: 0.1,
  optionPoolInPreMoney: true,
  liquidationPrefMultiple: 1,
  participation: "none",
  antiDilution: "broad",
  vetoRights: [],
  dividendPct: 0,
  expiryDate: null,
};

export const offerA: SavedOffer = {
  id: "fixture-a",
  name: "Northwind Capital (higher valuation)",
  savedAt: "2026-12-10",
  terms: { ...baseTerms, investorName: "Northwind Capital", preMoneyValuation: 10e6, participation: "full", vetoRights: ["Any new share issue", "Budget approval"], boardSeats: { founders: 1, investors: 2, independent: 0 }, expiryDate: "2026-12-30" },
  result: makeResult(10e6, 2e6, true),
};

export const offerB: SavedOffer = {
  id: "fixture-b",
  name: "Harbor Ventures (lower valuation)",
  savedAt: "2026-12-12",
  terms: { ...baseTerms, investorName: "Harbor Ventures", preMoneyValuation: 8e6, antiDilution: "broad", boardSeats: { founders: 2, investors: 1, independent: 0 }, expiryDate: "2027-01-15" },
  result: makeResult(8e6, 2e6, false),
};

export const fixtureOffers: SavedOffer[] = [offerA, offerB];

export const fixtureLevers: Lever[] = [
  { term: "Participation", change: "Full participation -> non-participating", founderGainAtExit: { 20e6: 0.6e6, 50e6: 1.7e6, 100e6: 3.3e6 }, verdict: "must-have" },
  { term: "Option pool", change: "10% in pre-money -> 10% after closing", founderGainAtExit: { 20e6: 0.3e6, 50e6: 0.8e6, 100e6: 1.6e6 }, verdict: "nice-to-have" },
  { term: "Valuation", change: "$10M -> $11M pre-money", founderGainAtExit: { 20e6: 0.1e6, 50e6: 0.4e6, 100e6: 0.9e6 }, verdict: "nice-to-have" },
  { term: "Board seats", change: "1 founder, 2 investor -> 2 founder, 1 investor", founderGainAtExit: { 20e6: 0, 50e6: 0, 100e6: 0 }, verdict: "can-give-up" },
];

export const fixtureWalkAway: Lever[] = [
  fixtureLevers[0],
  fixtureLevers[2],
  fixtureLevers[3],
];

export const fixtureLog: Checkpoint[] = [
  { id: "terms", status: "approved", edits: [{ field: "participation", from: "none", to: "full", at: "2026-12-16T10:12:00Z" }] },
  { id: "priorities", status: "approved", edits: [] },
];
