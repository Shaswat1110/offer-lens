import { beforeEach, describe, expect, it } from "vitest";
import { createState } from "./flow/machine";
import { loadPrefs, localOfferStore, savePrefs } from "./storage";

class MemStorage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

beforeEach(() => {
  (globalThis as unknown as { localStorage: unknown }).localStorage = new MemStorage();
});

describe("local offer store", () => {
  it("saves, lists newest first, gets and removes", async () => {
    const a = createState("a", "2026-12-17T10:00:00Z");
    const b = { ...createState("b", "2026-12-17T11:00:00Z"), updatedAt: "2026-12-17T11:00:00Z" };
    await localOfferStore.save(a);
    await localOfferStore.save(b);
    expect((await localOfferStore.list()).map((s) => s.id)).toEqual(["b", "a"]);
    expect((await localOfferStore.get("a"))?.id).toBe("a");
    await localOfferStore.remove("a");
    expect(await localOfferStore.get("a")).toBeNull();
  });
  it("ignores corrupt entries", async () => {
    localStorage.setItem("offerlens.offer.x", "{not json");
    expect(await localOfferStore.list()).toEqual([]);
  });
  it("remembers preferences", () => {
    expect(loadPrefs()).toEqual({ length: "short", tone: "plain" });
    savePrefs({ length: "detailed", tone: "formal" });
    expect(loadPrefs()).toEqual({ length: "detailed", tone: "formal" });
  });
});
