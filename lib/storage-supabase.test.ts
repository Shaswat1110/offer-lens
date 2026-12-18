import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createState } from "@/lib/flow/machine";
import type { OfferStore } from "@/lib/storage";
import { createSupabaseOfferStore, importLocalOffers } from "./storage-supabase";

const ID = "00000000-0000-4000-8000-000000000001";
const ID2 = "00000000-0000-4000-8000-000000000002";

function fake(rows: { state: unknown }[]) {
  const calls: { op: string; arg?: unknown }[] = [];
  const q: Record<string, unknown> = {};
  const self = () => q;
  Object.assign(q, {
    select: self, not: self, eq: self,
    limit: () => Promise.resolve({ data: rows, error: null }),
    maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }),
    upsert: (arg: unknown) => { calls.push({ op: "upsert", arg }); return Promise.resolve({ error: null }); },
    delete: () => { calls.push({ op: "delete" }); return q; },
    insert: (arg: unknown) => { calls.push({ op: "insert", arg }); return Promise.resolve({ error: null }); },
    then: (r: (v: unknown) => unknown) => r({ error: null }),
  });
  return { client: { from: () => q } as unknown as SupabaseClient, calls };
}

describe("supabase offer store", () => {
  it("lists valid states newest first and skips malformed rows", async () => {
    const a = createState(ID, "2026-12-17T10:00:00Z");
    const b = createState(ID2, "2026-12-17T11:00:00Z");
    const { client } = fake([{ state: a }, { state: { junk: 1 } }, { state: b }]);
    expect((await createSupabaseOfferStore(client).list()).map((s) => s.id)).toEqual([ID2, ID]);
  });
  it("runs quick saves in order, the newest state wins, and a read waits for it", async () => {
    let stored: unknown = null;
    let delay = 40; // the first save is the slowest, as on a bad connection
    const q: Record<string, unknown> = {};
    const self = () => q;
    Object.assign(q, {
      select: self, eq: self, delete: self,
      maybeSingle: () => Promise.resolve({ data: stored ? { state: stored } : null, error: null }),
      upsert: (row: { state: unknown }) => new Promise((r) => { const d = delay; delay = 1; setTimeout(() => { stored = row.state; r({ error: null }); }, d); }),
      then: (r: (v: unknown) => unknown) => r({ error: null }),
    });
    const store = createSupabaseOfferStore({ from: () => q } as unknown as SupabaseClient);
    const s = createState(ID, "2026-12-17T10:00:00Z");
    void store.save({ ...s, title: "one" });
    void store.save({ ...s, title: "two" });
    void store.save({ ...s, title: "three" });
    expect((await store.get(ID))?.title).toBe("three");
  });

  it("saves with the state column and never sends a non-UUID id", async () => {
    const { client, calls } = fake([]);
    const store = createSupabaseOfferStore(client);
    await store.save(createState(ID, "2026-12-17T10:00:00Z"));
    await store.save(createState("local-123", "2026-12-17T10:00:00Z"));
    const ups = calls.filter((c) => c.op === "upsert");
    expect(ups).toHaveLength(1);
    expect((ups[0].arg as { id: string; state: unknown }).id).toBe(ID);
  });
  it("get returns null for a non-UUID id without calling the database", async () => {
    const { client, calls } = fake([]);
    expect(await createSupabaseOfferStore(client).get("nope")).toBeNull();
    expect(calls).toHaveLength(0);
  });
});

describe("importLocalOffers", () => {
  it("imports only offers the cloud does not have", async () => {
    const saved: string[] = [];
    const cloud: OfferStore = {
      list: async () => [createState(ID, "2026-12-17T10:00:00Z")],
      get: async () => null,
      save: async (s) => { saved.push(s.id); },
      remove: async () => {},
    };
    const local = [createState(ID, "2026-12-17T10:00:00Z"), createState(ID2, "2026-12-17T11:00:00Z"), createState("local-1", "2026-12-17T11:00:00Z")];
    expect(await importLocalOffers(cloud, local)).toBe(1);
    expect(saved).toEqual([ID2]);
  });
});
