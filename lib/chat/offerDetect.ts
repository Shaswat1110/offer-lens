// Decides if pasted text is a term sheet or just talk. Pure and fast: no AI call, no quota.
// It counts term-sheet cues (money, deal words, percents). Length alone never makes text an offer.

const TERM_CUES: RegExp[] = [
  /pre-?\s?money/i,
  /post-?\s?money/i,
  /liquidation/i,
  /(non-?\s?)?participat/i,
  /anti-?\s?dilution/i,
  /option pool/i,
  /\bboard\b/i,
  /\binvestors?\b/i,
  /\bvaluation\b/i,
  /valuation cap/i,
  /\bterm sheet\b/i,
  /\bseries [a-c]\b/i,
  /\bpreferred (stock|shares?)\b/i,
  /\bveto/i,
  /\bdividends?\b/i,
  /\bprotective provisions?\b/i,
  /\bdrag-?\s?along\b/i,
  /\bconvertible note\b|\bsafe\b/i,
  /\bfully diluted\b/i,
  /\bper share\b/i,
  /\bexclusiv(e|ity)\b|\bno-?shop\b/i,
  // French and Spanish cues, so a foreign-language offer is still read as an offer
  /valorisation|valoraci[oó]n/i,
  /pr[ée]f[ée]rence de liquidation|preferencia de liquidaci[oó]n/i,
  /investisseurs?|inversor(es)?/i,
  /conseil d'administration|consejo de administraci[oó]n/i,
];

const MONEY = /(?:[$€£]\s?\d[\d,.]*\s?(?:k|m|mm|bn|million|billion)?\b|\b\d[\d,.]*\s?(?:k|m|mm|million|billion)\b|\b\d[\d,.]*\s?(?:usd|eur|gbp|dollars|euros)\b)/gi;
const PERCENT = /\d+(?:[.,]\d+)?\s?%/g;
const MULTIPLE = /\b\d(?:\.\d)?\s?x\b/gi;

export type OfferVerdict = { isOffer: boolean; score: number; cues: number; money: number };

export function classifyOffer(input: string): OfferVerdict {
  const t = (input ?? "").trim();
  const none = { isOffer: false, score: 0, cues: 0, money: 0 };
  if (t.length < 20) return none;
  const words = t.split(/\s+/).filter(Boolean).length;
  const cues = TERM_CUES.filter((r) => r.test(t)).length;
  const money = (t.match(MONEY) ?? []).length;
  const pct = (t.match(PERCENT) ?? []).length + (t.match(MULTIPLE) ?? []).length;
  const score = cues * 2 + Math.min(money, 3) + Math.min(pct, 2);
  const question = /\?\s*$/.test(t) || /^\s*(what|how|why|when|can|could|should|is|are|do|does|explain|tell me)\b/i.test(t);
  // A short question that uses deal words ("what is a 2x liquidation preference?") is a question, not an offer.
  if (question && words < 40 && cues < 5) return { isOffer: false, score, cues, money };
  const isOffer = cues >= 2 && score >= 6 && words >= 6;
  return { isOffer, score, cues, money };
}

export function looksLikeOffer(text: string): boolean {
  return classifyOffer(text).isOffer;
}
