import { describe, expect, it } from "vitest";
import { FIELD_META, parseFieldInput } from "./fields";

const meta = (k: string) => FIELD_META.find((m) => m.key === k)!;

describe("parseFieldInput", () => {
  it("parses money shorthand", () => {
    expect(parseFieldInput(meta("investment"), "$2.5m")).toEqual({ ok: true, value: 2_500_000 });
    expect(parseFieldInput(meta("investment"), "3,000,000")).toEqual({ ok: true, value: 3_000_000 });
    expect(parseFieldInput(meta("investment"), "lots").ok).toBe(false);
  });
  it("parses percentages as fractions", () => {
    expect(parseFieldInput(meta("optionPoolPct"), "10%")).toEqual({ ok: true, value: 0.1 });
    expect(parseFieldInput(meta("optionPoolPct"), "10")).toEqual({ ok: true, value: 0.1 });
    expect(parseFieldInput(meta("optionPoolPct"), "0.15")).toEqual({ ok: true, value: 0.15 });
  });
  it("parses board seats, lists, enums, dates and empty", () => {
    expect(parseFieldInput(meta("boardSeats"), "2 / 2 / 1")).toEqual({ ok: true, value: { founders: 2, investors: 2, independent: 1 } });
    expect(parseFieldInput(meta("boardSeats"), "2/2").ok).toBe(false);
    expect(parseFieldInput(meta("vetoRights"), "a; b")).toEqual({ ok: true, value: ["a", "b"] });
    expect(parseFieldInput(meta("participation"), "capped")).toEqual({ ok: true, value: "capped" });
    expect(parseFieldInput(meta("participation"), "weird").ok).toBe(false);
    expect(parseFieldInput(meta("expiryDate"), "2026-12-31").ok).toBe(true);
    expect(parseFieldInput(meta("expiryDate"), "31/12/2026").ok).toBe(false);
    expect(parseFieldInput(meta("investment"), " ")).toEqual({ ok: true, value: null });
  });
});
