/**
 * Invented sample offers for the demo and the tests. SYNTHETIC: the names, numbers and terms are made up
 * and do not describe any real investor or company.
 *
 * Offers A and B are the "higher valuation but worse deal" pair. A has the bigger valuation ($10M pre)
 * but a 2x full participating preference. B has a lower valuation ($8M pre) but a plain 1x non-participating one.
 * With no option pool, a $20M exit pays founders $13.33M under A and $16M under B.
 * Under B founders get more at every exit up to $100M; above that A pays more.
 */
import type { Terms } from "@/lib/types";

export type SampleOffer = { id: string; label: string; description: string; terms: Terms };

const base = {
  optionPoolPct: 0,
  optionPoolInPreMoney: true,
  boardSeats: { founders: 2, investors: 1, independent: 0 },
  vetoRights: [] as string[],
  dividendPct: 0,
  expiryDate: null,
};

export const offerA: SampleOffer = {
  id: "offer-a",
  label: "Offer A: Northwind Ventures (synthetic)",
  description: "Higher valuation, but 2x full participating and a full-ratchet clause.",
  terms: {
    ...base,
    investorName: "Northwind Ventures (synthetic)",
    investment: 2_000_000,
    preMoneyValuation: 10_000_000,
    liquidationPrefMultiple: 2,
    participation: "full",
    antiDilution: "full-ratchet",
    boardSeats: { founders: 2, investors: 2, independent: 1 },
    vetoRights: ["new share issues", "sale of the company"],
  },
};

export const offerB: SampleOffer = {
  id: "offer-b",
  label: "Offer B: Fictional Fern Capital (synthetic)",
  description: "Lower valuation, but a plain 1x non-participating preference.",
  terms: {
    ...base,
    investorName: "Fictional Fern Capital (synthetic)",
    investment: 2_000_000,
    preMoneyValuation: 8_000_000,
    liquidationPrefMultiple: 1,
    participation: "none",
    antiDilution: "broad",
  },
};

export const offerC: SampleOffer = {
  id: "offer-c",
  label: "Offer C: Example Harbor Partners (synthetic)",
  description: "Bigger cheque, 1.5x preference participating up to a 3x cap, 10% option pool in the pre-money.",
  terms: {
    ...base,
    investorName: "Example Harbor Partners (synthetic)",
    investment: 3_000_000,
    preMoneyValuation: 12_000_000,
    optionPoolPct: 0.1,
    optionPoolInPreMoney: true,
    liquidationPrefMultiple: 1.5,
    participation: "capped",
    capMultiple: 3,
    antiDilution: "narrow",
    boardSeats: { founders: 2, investors: 1, independent: 1 },
    vetoRights: ["budget changes above 20%"],
    dividendPct: 0.06,
  },
};

export const sampleOffers: SampleOffer[] = [offerA, offerB, offerC];
