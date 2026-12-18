import { expect, it } from "vitest";
import { sameValue } from "./same-value";

it("treats the same offer as equal whatever the key order, and different offers as different", () => {
  expect(sameValue({ a: 1, board: { x: 1, y: 2 }, c: undefined }, { board: { y: 2, x: 1 }, a: 1 })).toBe(true);
  expect(sameValue({ a: 1 }, { a: 2 })).toBe(false);
  expect(sameValue(["a", "b"], ["b", "a"])).toBe(false);
  expect(sameValue(null, undefined)).toBe(false);
});
