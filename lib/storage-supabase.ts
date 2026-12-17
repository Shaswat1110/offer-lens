// Cloud storage for signed-in users. Same methods as the guest (localStorage) storage in lib/storage.ts.
// Every call runs as the signed-in user, so Row Level Security limits it to that user's rows.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { ExtractionResult, Terms } from "@/lib/types";

export type StoredOffer = {
  id: string;
  name: string;
  terms: Terms;
  extraction?: ExtractionResult | null;
  createdAt: string; // ISO
};

export type DecisionEntry = { offerId?: string | null; field: string; from: unknown; to: unknown; at?: string };

/** Assumed shape of the interface chat-shell defines in lib/storage.ts. */
export interface OfferStorage {
  listOffers(): Promise<StoredOffer[]>;
  saveOffer(offer: Omit<StoredOffer, "id" | "createdAt"> & { id?: string; createdAt?: string }): Promise<StoredOffer>;
  deleteOffer(id: string): Promise<void>;
  logDecision(entry: DecisionEntry): Promise<void>;
  deleteAll(): Promise<void>;
}

const Row = z.object({
  id: z.string(),
  name: z.string(),
  terms: Terms,
  extraction: ExtractionResult.nullable().optional(),
  created_at: z.string(),
});

const isUuid = (s: string | undefined): s is string => !!s && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

function fromRow(raw: unknown): StoredOffer | null {
  const r = Row.safeParse(raw);
  if (!r.success) return null; // skip rows that no longer match the schema instead of crashing the page
  return { id: r.data.id, name: r.data.name, terms: r.data.terms, extraction: r.data.extraction ?? null, createdAt: r.data.created_at };
}

export function createSupabaseStorage(supabase: SupabaseClient): OfferStorage {
  return {
    async listOffers() {
      const { data, error } = await supabase.from("offers").select("id,name,terms,extraction,created_at").order("created_at", { ascending: false }).limit(200);
      if (error) throw new Error("Could not load saved offers.");
      return (data ?? []).map(fromRow).filter((o): o is StoredOffer => o !== null);
    },

    async saveOffer(offer) {
      const row = {
        ...(isUuid(offer.id) ? { id: offer.id } : {}),
        name: offer.name.slice(0, 200) || "Untitled offer",
        terms: offer.terms,
        extraction: offer.extraction ?? null,
        ...(offer.createdAt ? { created_at: offer.createdAt } : {}),
      };
      // user_id is filled by the database default (auth.uid()) and checked by RLS.
      const { data, error } = await supabase.from("offers").upsert(row).select("id,name,terms,extraction,created_at").single();
      if (error) throw new Error("Could not save the offer.");
      const saved = fromRow(data);
      if (!saved) throw new Error("Saved offer came back in an unexpected shape.");
      return saved;
    },

    async deleteOffer(id) {
      const { error } = await supabase.from("offers").delete().eq("id", id);
      if (error) throw new Error("Could not delete the offer.");
    },

    async logDecision(entry) {
      const { error } = await supabase.from("decisions").insert({
        offer_id: isUuid(entry.offerId ?? undefined) ? entry.offerId : null,
        field: entry.field.slice(0, 100),
        from_value: entry.from ?? null,
        to_value: entry.to ?? null,
        ...(entry.at ? { at: entry.at } : {}),
      });
      if (error) throw new Error("Could not log the decision.");
    },

    async deleteAll() {
      const { error } = await supabase.rpc("delete_my_data");
      if (error) throw new Error("Could not delete your data.");
    },
  };
}

/**
 * Called once after first sign-in when the guest has local offers.
 * Copies them to the cloud (ids that are not UUIDs get new ones). Returns how many were imported.
 * The caller decides whether to clear the local copy afterwards.
 */
export async function importLocalOffers(cloud: OfferStorage, local: StoredOffer[]): Promise<number> {
  const existing = new Set((await cloud.listOffers()).map((o) => o.id));
  let n = 0;
  for (const o of local) {
    if (existing.has(o.id)) continue;
    await cloud.saveOffer(o);
    n += 1;
  }
  return n;
}
