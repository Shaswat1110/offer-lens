import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseStorage, importLocalOffers, type OfferStorage, type StoredOffer } from "./storage-supabase";

const terms = { investorName: "A", investment: 1, preMoneyValuation: 4, optionPoolPct: 0, optionPoolInPreMoney: true, liquidationPrefMultiple: 1, participation: "none" as const, antiDilution: "broad" as const, vetoRights: [], dividendPct: 0, expiryDate: null };

function fakeClient(rows: unknown[]) {
  const calls: string[] = [];
  const q: Record<string, unknown> = {};
  const chain = () => q;
  Object.assign(q, {
    select: chain, order: chain, limit: () => Promise.resolve({ data: rows, error: null }),
    upsert: (r: unknown) => { calls.push("upsert:" + JSON.stringify(r)); return q; },
    single: () => Promise.resolve({ data: rows[0], error: null }),
  });
  return { client: { from: () => q, rpc: (n: string) => { calls.push("rpc:" + n); return Promise.resolve({ error: null }); } } as unknown as SupabaseClient, calls };
}

describe("supabase storage", () => {
  it("skips malformed rows instead of crashing", async () => {
    const good = { id: "1", name: "n", terms, extraction: null, created_at: "2026-01-01T00:00:00Z" };
    const { client } = fakeClient([good, { id: "2", name: "bad", terms: { nope: 1 }, created_at: "x" }]);
    const list = await createSupabaseStorage(client).listOffers();
    expect(list.map((o) => o.id)).toEqual(["1"]);
  });
  it("deleteAll calls the delete_my_data function", async () => {
    const { client, calls } = fakeClient([]);
    await createSupabaseStorage(client).deleteAll();
    expect(calls).toContain("rpc:delete_my_data");
  });
  it("does not send non-UUID ids to the database", async () => {
    const row = { id: "00000000-0000-4000-8000-000000000001", name: "n", terms, extraction: null, created_at: "2026-01-01T00:00:00Z" };
    const { client, calls } = fakeClient([row]);
    await createSupabaseStorage(client).saveOffer({ id: "local-123", name: "n", terms });
    expect(calls[0]).not.toContain("local-123");
  });
});

describe("importLocalOffers", () => {
  it("imports only offers the cloud does not have", async () => {
    const saved: string[] = [];
    const cloud = {
      listOffers: async () => [{ id: "a" }] as StoredOffer[],
      saveOffer: async (o: StoredOffer) => { saved.push(o.id); return o; },
    } as unknown as OfferStorage;
    const mk = (id: string): StoredOffer => ({ id, name: id, terms, createdAt: "2026-01-01T00:00:00Z" });
    expect(await importLocalOffers(cloud, [mk("a"), mk("b")])).toBe(1);
    expect(saved).toEqual(["b"]);
  });
});
