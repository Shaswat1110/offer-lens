/**
 * Payout waterfall for ONE priced round and ONE investor class. Pure maths, no AI, no network.
 *
 * Assumptions, in plain words:
 * - Post-money = pre-money + investment. Investor as-converted ownership = investment / post-money.
 * - The option pool (a share of post-money) is counted as fully granted common stock with no strike price.
 *   That is the worst case for founders.
 * - Pool in the pre-money (optionPoolInPreMoney = true): the pool is created before the investor buys in,
 *   so it comes out of the founders' side only. Founders own 1 - investor - pool.
 * - Pool NOT in the pre-money: the pool is added on top and dilutes everyone pro rata.
 *   Investor owns ownership * (1 - pool). Founders own (1 - ownership) * (1 - pool).
 * - Founders and the pool share the common proceeds (exit minus investor payout) in proportion to their stakes.
 *   Founder payout is the founders' part only. The pool's part is not paid to founders.
 * - Preference = multiple * investment, paid first, never more than the exit value.
 * - none:   investor gets max(preference, ownership * exit).
 * - full:   investor gets preference + ownership * (exit - preference).
 * - capped: like full, but total capped at capMultiple * investment; the investor converts to common
 *           when ownership * exit is higher. A missing capMultiple is treated as full participation.
 * - Not modelled: anti-dilution, dividends, debt, later rounds, taxes, fees, escrow, vesting, other share classes.
 *   Exits are the equity value that is shared out.
 */
import type { PayoutResult, PayoutRow, Terms } from "../types";

export const DEFAULT_EXIT_MULTIPLES = [0.5, 1, 2, 5, 10];

export type Stakes = { investor: number; founders: number; pool: number };

export function postMoney(t: Terms): number {
  return t.preMoneyValuation + t.investment;
}

/** Fully diluted stakes after the round, per the pool assumption above. */
export function stakes(t: Terms): Stakes {
  const own = t.investment / postMoney(t);
  const pool = t.optionPoolPct;
  if (t.optionPoolInPreMoney) {
    return { investor: own, pool, founders: Math.max(0, 1 - own - pool) };
  }
  return { investor: own * (1 - pool), pool, founders: (1 - own) * (1 - pool) };
}

/** Default exit grid: 0.5x, 1x, 2x, 5x, 10x of post-money. */
export function defaultExits(t: Terms): number[] {
  const post = postMoney(t);
  return DEFAULT_EXIT_MULTIPLES.map((m) => post * m);
}

export type InvestorBreakdown = {
  investor: number;
  mode: string; // which branch paid the investor
  pref: number;
  asConverted: number;
  explain: string;
};

export function fmtUsd(n: number): string {
  const a = Math.abs(n);
  const s = a >= 1e9 ? `${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(1)}K` : a.toFixed(0);
  return `${n < 0 ? "-" : ""}$${s}`;
}
const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
const mult = (x: number) => `${Number.isInteger(x) ? x : +x.toFixed(2)}x`;

/** What the investor takes at one exit value. */
export function investorTake(t: Terms, exit: number): InvestorBreakdown {
  const { investor: own } = stakes(t);
  const prefFull = t.liquidationPrefMultiple * t.investment;
  const pref = Math.min(prefFull, exit);
  const asConverted = own * exit;
  const prefTxt =
    pref < prefFull
      ? `pref = min(${mult(t.liquidationPrefMultiple)} x ${fmtUsd(t.investment)}, ${fmtUsd(exit)}) = ${fmtUsd(pref)}`
      : `pref = ${mult(t.liquidationPrefMultiple)} x ${fmtUsd(t.investment)} = ${fmtUsd(pref)}`;
  const convTxt = `as-converted = ${pct(own)} x ${fmtUsd(exit)} = ${fmtUsd(asConverted)}`;
  const partTxt = `${fmtUsd(pref)} + ${pct(own)} x (${fmtUsd(exit)} - ${fmtUsd(pref)})`;

  if (t.participation === "none") {
    const investor = Math.max(pref, asConverted);
    const mode = asConverted > pref ? "converts" : "takes preference";
    return { investor, mode, pref, asConverted, explain: `non-participating: ${prefTxt}; ${convTxt}; investor = max(${fmtUsd(pref)}, ${fmtUsd(asConverted)}) = ${fmtUsd(investor)} (${mode})` };
  }

  const participating = pref + own * (exit - pref);
  if (t.participation === "full" || t.capMultiple === undefined) {
    return { investor: participating, mode: "participates", pref, asConverted, explain: `full participating: ${prefTxt}; investor = ${partTxt} = ${fmtUsd(participating)}` };
  }

  const cap = Math.min(t.capMultiple * t.investment, exit);
  const capped = Math.min(participating, cap);
  const investor = Math.max(capped, asConverted);
  const mode = asConverted > capped ? "converts" : participating > cap ? "at cap" : "participates";
  return {
    investor,
    mode,
    pref,
    asConverted,
    explain:
      `capped participating (cap ${mult(t.capMultiple)} x ${fmtUsd(t.investment)} = ${fmtUsd(t.capMultiple * t.investment)}): ${prefTxt}; ` +
      `participating = ${partTxt} = ${fmtUsd(participating)}, capped = ${fmtUsd(capped)}; ${convTxt}; investor = max(${fmtUsd(capped)}, ${fmtUsd(asConverted)}) = ${fmtUsd(investor)} (${mode})`,
  };
}

export type Split = { investor: number; founders: number; pool: number; explain: string };

/** Investor, founder and pool payout at one exit value. Total always equals the exit. */
export function splitAt(t: Terms, exit: number): Split {
  const e = Math.max(0, exit);
  const inv = investorTake(t, e);
  const investor = Math.min(inv.investor, e);
  const common = e - investor;
  const s = stakes(t);
  const commonStake = s.founders + s.pool;
  const fShare = commonStake > 0 ? s.founders / commonStake : 0;
  const founders = common * fShare;
  return {
    investor,
    founders,
    pool: common - founders,
    explain: `${inv.explain}. Common = ${fmtUsd(e)} - ${fmtUsd(investor)} = ${fmtUsd(common)}; founders hold ${pct(fShare)} of common = ${fmtUsd(founders)}`,
  };
}

/** Founder payout at one exit value. Used by compare and solver. */
export function founderPayoutAt(t: Terms, exit: number): number {
  return splitAt(t, exit).founders;
}

export function computePayout(terms: Terms, exits: number[]): PayoutResult {
  const post = postMoney(terms);
  const s = stakes(terms);
  const grid = exits.length > 0 ? exits : defaultExits(terms);
  const rows: PayoutRow[] = grid.map((exit) => {
    const r = splitAt(terms, exit);
    return {
      exit,
      investorPayout: r.investor,
      founderPayout: r.founders,
      founderPct: exit > 0 ? r.founders / exit : 0,
      formula: r.explain,
    };
  });

  const assumptions = [
    `Post-money = ${fmtUsd(terms.preMoneyValuation)} + ${fmtUsd(terms.investment)} = ${fmtUsd(post)}.`,
    `Investor as-converted ownership = ${fmtUsd(terms.investment)} / ${fmtUsd(post)} = ${pct(terms.investment / post)}${terms.optionPoolPct > 0 && !terms.optionPoolInPreMoney ? `; after the pool is added on top it is ${pct(s.investor)}` : ""}.`,
    terms.optionPoolPct > 0
      ? terms.optionPoolInPreMoney
        ? `Option pool of ${pct(terms.optionPoolPct)} is in the pre-money, so it comes only out of the founders' side (founders own ${pct(s.founders)}).`
        : `Option pool of ${pct(terms.optionPoolPct)} is added after the round and dilutes everyone pro rata (founders own ${pct(s.founders)}).`
      : "No option pool.",
    "The pool is treated as fully granted common stock, so it takes its share of the common proceeds. This is the worst case for founders.",
    "One priced round, one investor class. Anti-dilution, dividends, debt, later rounds, taxes and fees are not modelled.",
    "Exit value is the equity value shared out to shareholders.",
  ];
  if (terms.participation === "capped" && terms.capMultiple === undefined) {
    assumptions.push("Participation is 'capped' but no cap was given, so it is treated as full participation.");
  }

  return { postMoney: post, investorOwnership: s.investor, rows, assumptions };
}
