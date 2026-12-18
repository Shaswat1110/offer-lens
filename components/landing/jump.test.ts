import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickTarget } from "./jump";

const nav = readFileSync("components/landing/SiteNav.tsx", "utf8");
const page = readFileSync("components/landing/Sections.tsx", "utf8");

describe("menu links", () => {
  const lists = [...nav.matchAll(/to: \[([^\]]+)\]/g)].map((m) => m[1]);
  it("each point to a place that exists, once", () => {
    expect(lists.length).toBe(12);
    for (const id of lists.flatMap((l) => [...l.matchAll(/"([^"]+)"/g)].map((m) => m[1]))) {
      expect(page.match(new RegExp(`\\bid(="|: ")${id}"`, "g")), id).toHaveLength(1);
    }
  });
  it("never share a target", () => {
    expect(new Set(lists).size).toBe(lists.length);
  });
  it("stops at the section, or at the card on a small screen", () => {
    expect(pickTarget(2000, 12, 2600, 800)).toBe("section");
    expect(pickTarget(2000, 32, 3100, 800)).toBe("card");
  });
});
