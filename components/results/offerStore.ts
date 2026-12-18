/**
 * Where the compare page gets saved offers: the same store the chat saves into
 * (localStorage by default, Supabase after sign-in). Only offers with confirmed terms and a payout are listed.
 */
import { offerLabel } from "@/lib/flow/fields";
import { getOfferStore } from "@/lib/offer-store";
import type { SavedOffer } from "./fixtures";

export interface OfferStore {
  list(): Promise<SavedOffer[]>;
}

export const localOfferStore: OfferStore = {
  async list() {
    const all = await getOfferStore().list();
    const seen = new Set<string>();
    const out: SavedOffer[] = [];
    for (const s of all) {
      if (!s.terms || !s.payout || seen.has(s.id)) continue;
      seen.add(s.id);
      out.push({ id: s.id, name: offerLabel(s.terms), savedAt: s.updatedAt.slice(0, 10), terms: s.terms, result: s.payout });
    }
    return out;
  },
};
