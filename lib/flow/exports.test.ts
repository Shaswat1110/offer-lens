import { describe, expect, it } from "vitest";
import { offerA } from "@/components/results/fixtures";
import { buildCalendarFile, buildLawyerFile, buildReminderEvents } from "./exports";
import { createState } from "./machine";
import type { Ask, FlowState } from "./types";

const NOW = new Date("2026-12-18T09:00:00Z");

const ask = (over: Partial<Ask>): Ask => ({
  id: "a1",
  term: "Participation",
  change: "full -> none",
  verdict: "must-have",
  category: "downside",
  text: "Remove participation.",
  status: "accepted",
  founderGainAtExit: {},
  ...over,
});

function stateWith(over: Partial<FlowState> = {}, expiryDate: string | null = "2026-12-31"): FlowState {
  return { ...createState("s1", NOW.toISOString()), terms: { ...offerA.terms, investorName: "Northwind", expiryDate }, asks: [ask({})], ...over };
}

describe("lawyer questions file", () => {
  it("is null before terms are confirmed", () => {
    expect(buildLawyerFile(createState("x", NOW.toISOString()))).toBeNull();
  });
  it("has numbered questions, the asks block, and the disclaimer last", () => {
    const md = buildLawyerFile(stateWith())!;
    expect(md).toContain("# Questions for my lawyer: Northwind");
    expect(md).toMatch(/^1\. \*\*/m);
    expect(md).toContain("## Changes I plan to ask for");
    expect(md).toContain("1. **Participation.** Remove participation.");
    expect(md.trimEnd().endsWith("not legal advice._")).toBe(true);
  });
  it("leaves out the asks block when every ask is dropped, and has no empty sections", () => {
    const md = buildLawyerFile(stateWith({ asks: [ask({ status: "dropped" })] }))!;
    expect(md).not.toContain("Changes I plan to ask for");
    // every heading is followed by content
    const parts = md.split(/^#{1,3} .*$/m).slice(1);
    for (const p of parts) expect(p.trim().length).toBeGreaterThan(0);
    for (const line of md.split("\n")) expect(line).not.toMatch(/undefined|null|NaN/);
  });
});

describe("calendar file", () => {
  it("is valid .ics with CRLF, matching BEGIN/END and 3 events for a far expiry", () => {
    const ics = buildCalendarFile(stateWith(), NOW)!;
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    const count = (s: string) => ics.match(new RegExp(s, "g"))?.length ?? 0;
    expect(count("BEGIN:VEVENT")).toBe(3);
    expect(count("END:VEVENT")).toBe(3);
    expect(count("BEGIN:VALARM")).toBe(count("END:VALARM"));
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261227");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261224");
    expect(ics).toContain("SUMMARY:Offer from Northwind expires");
    const uids = ics.match(/^UID:.*$/gm)!;
    expect(new Set(uids).size).toBe(uids.length);
  });
  it("skips reminder dates that are already in the past", () => {
    const ev = buildReminderEvents(stateWith({}, "2026-12-20"), NOW);
    expect(ev.map((e) => e.date)).toEqual(["2026-12-20"]);
  });
  it("is null with no expiry date or an expiry in the past", () => {
    expect(buildCalendarFile(stateWith({}, null), NOW)).toBeNull();
    expect(buildCalendarFile(stateWith({}, "2026-12-01"), NOW)).toBeNull();
    expect(buildCalendarFile(stateWith({}, "not a date"), NOW)).toBeNull();
  });
  it("names the asks in the counter-proposal reminder", () => {
    const counter = buildReminderEvents(stateWith(), NOW).find((e) => e.id.endsWith("counter"))!;
    expect(counter.description).toContain("Participation");
  });
});
