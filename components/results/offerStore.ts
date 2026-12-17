/**
 * Adapter point: where saved offers come from.
 * Today: localStorage on this device (key below), falling back to fixtures so the page demos.
 * At merge: implement OfferStore on top of the auth-db session's saved offers and pass it to the page.
 */
import type { SavedOffer } from "./fixtures";
import { fixtureOffers } from "./fixtures";

export interface OfferStore {
  list(): Promise<SavedOffer[]>;
}

export const OFFERS_KEY = "offer-lens:saved-offers";

export const localOfferStore: OfferStore = {
  async list() {
    try {
      const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(OFFERS_KEY);
      const parsed = raw ? (JSON.parse(raw) as SavedOffer[]) : [];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : fixtureOffers;
    } catch {
      return fixtureOffers;
    }
  },
};
