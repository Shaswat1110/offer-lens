/**
 * ADAPTERS: the only file that knows which module does which step.
 * Real wiring (after merge):
 *   extract       -> POST /api/extract (Gemini free, Groq backup, saved result if both fail)
 *   readPdf       -> browser PDF text reader (lib/pdf.ts)
 *   computePayout -> lib/payout (pure math, no AI)
 *   compare       -> lib/payout compareOffers against the founder's most recent other saved offer
 *   suggestLevers -> lib/payout sensitivity
 */
import type { Compare, ExtractionResult, Lever, PayoutResult, Terms } from "@/lib/types";
import { computePayout } from "@/lib/payout/waterfall";
import { compareOffers } from "@/lib/payout/compare";
import { sensitivity } from "@/lib/payout/solver";
import { extractPdfText } from "@/lib/pdf";
import { getOfferStore } from "@/lib/offer-store";
import { sameValue } from "@/lib/same-value";

export type Adapters = {
  extract(text: string): Promise<ExtractionResult>;
  readPdf(file: File): Promise<string>;
  computePayout(terms: Terms): Promise<PayoutResult>;
  compare(terms: Terms, payout: PayoutResult): Promise<Compare>;
  suggestLevers(terms: Terms, payout: PayoutResult): Promise<Lever[]>;
};

async function extract(text: string): Promise<ExtractionResult> {
  let res: Response;
  try {
    res = await fetch("/api/extract", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  const body = (await res.json().catch(() => null)) as { result?: ExtractionResult; error?: string } | null;
  if (!res.ok || !body?.result) throw new Error(body?.error ?? "Could not read this document. Try again in a moment.");
  return body.result;
}

const exitsOf = (p: PayoutResult) => p.rows.map((r) => r.exit);

async function compare(terms: Terms, payout: PayoutResult): Promise<Compare> {
  const none: Compare = { crossoverExit: null, note: "You have no other saved offers to compare yet. Save this one, then compare it with your next offer." };
  try {
    const others = (await getOfferStore().list()).filter((o) => o.terms && o.payout && o.step !== "input" && o.payout.rows.length > 0);
    // The current offer is saved as it is read, so skip any entry that has the same terms.
    const prev = others.find((o) => !sameValue(o.terms, terms));
    if (!prev?.terms) return none;
    const c = compareOffers(terms, prev.terms, exitsOf(payout));
    return { crossoverExit: c.crossoverExit, note: `Compared with ${prev.terms.investorName === "Investor" ? "your earlier offer" : prev.terms.investorName}. ${c.note}` };
  } catch {
    return none;
  }
}

export const adapters: Adapters = {
  extract,
  readPdf: extractPdfText,
  computePayout: async (t) => computePayout(t, []),
  compare,
  suggestLevers: async (t, p) => sensitivity(t, exitsOf(p)),
};
