import { describe, expect, it } from "vitest";
import { buildBriefHtml, buildBriefMarkdown, type BriefInput } from "./brief";
import { decisionLogMarkdown } from "./decisionLog";
import { formatUsd } from "./format";
import { buildIcs, escapeText, foldLine, offerExpiryEvent } from "./ics";
import { buildLawyerQuestions } from "./lawyerQuestions";
import { fixtureLevers, fixtureLog, fixtureWalkAway, offerA, offerB } from "@/components/results/fixtures";

const NOW = new Date("2026-12-17T08:00:00Z");

describe("ics", () => {
  const ics = buildIcs([{ id: "offer 1", summary: "Offer; expires, soon", description: "Line1\nLine2", date: "2026-12-30" }], NOW);

  it("uses CRLF and the required calendar frame", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(ics).toContain("PRODID:");
  });
  it("writes an all-day event with exclusive end date", () => {
    expect(ics).toContain("DTSTART;VALUE=DATE:20261230\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20261231\r\n");
    expect(ics).toContain("DTSTAMP:20261217T080000Z\r\n");
  });
  it("rolls the end date over month and year", () => {
    expect(buildIcs([{ id: "x", summary: "s", date: "2026-12-31" }], NOW)).toContain("DTEND;VALUE=DATE:20270101");
    expect(buildIcs([{ id: "x", summary: "s", date: "2028-02-28" }], NOW)).toContain("DTEND;VALUE=DATE:20280229");
  });
  it("escapes text and sanitizes the UID", () => {
    expect(ics).toContain("SUMMARY:Offer\\; expires\\, soon");
    expect(ics).toContain("DESCRIPTION:Line1\\nLine2");
    expect(ics).toContain("UID:offer-1@offer-lens");
    expect(escapeText("a\\b")).toBe("a\\\\b");
  });
  it("adds three display alarms by default", () => {
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(3);
    expect(ics).toContain("TRIGGER:-P7D");
    expect(ics).toContain("TRIGGER:-P1D");
    expect(ics).toContain("ACTION:DISPLAY");
  });
  it("folds lines over 75 octets without splitting multibyte characters", () => {
    const long = buildIcs([{ id: "x", summary: "é".repeat(100), date: "2026-12-30" }], NOW);
    const enc = new TextEncoder();
    for (const line of long.split("\r\n")) expect(enc.encode(line).length).toBeLessThanOrEqual(75);
    const unfolded = long.replace(/\r\n /g, "");
    expect(unfolded).toContain("SUMMARY:" + "é".repeat(100));
    expect(foldLine("a".repeat(200)).split("\r\n ")[0]).toHaveLength(75);
  });
  it("rejects bad dates", () => {
    expect(() => buildIcs([{ id: "x", summary: "s", date: "2026-02-30" }], NOW)).toThrow();
    expect(() => buildIcs([{ id: "x", summary: "s", date: "30/12/2026" }], NOW)).toThrow();
  });
  it("makes an expiry event only when the offer has an expiry", () => {
    expect(offerExpiryEvent({ id: "1", investorName: "A", expiryDate: null })).toBeNull();
    expect(offerExpiryEvent({ id: "1", investorName: "A", expiryDate: "2027-01-15" })?.summary).toContain("A");
  });
});

describe("lawyer questions", () => {
  it("asks about participation and vetoes present in the offer", () => {
    const qs = buildLawyerQuestions(offerA.terms);
    const topics = qs.map((q) => q.topic);
    expect(topics).toContain("Participation");
    expect(topics.filter((t) => t === "Veto right")).toHaveLength(2);
    expect(topics).toContain("Board control");
  });
  it("skips questions for terms that are not there", () => {
    const topics = buildLawyerQuestions({ ...offerB.terms, optionPoolPct: 0 }).map((q) => q.topic);
    expect(topics).not.toContain("Participation");
    expect(topics).not.toContain("Anti-dilution");
    expect(topics).not.toContain("Option pool");
  });
});

describe("decision log", () => {
  it("lists every edit with from and to", () => {
    const md = decisionLogMarkdown(fixtureLog);
    expect(md).toContain("participation changed from none to full");
    expect(md).toContain("Accepted as read");
  });
});

describe("brief", () => {
  const input: BriefInput = {
    offerName: "Northwind <script>",
    terms: offerA.terms,
    result: offerA.result,
    sensitivity: fixtureLevers,
    walkAway: fixtureWalkAway,
    exits: [20e6, 50e6, 100e6],
    founderTarget: 45e6,
    targetExit: 50e6,
    decisionLog: fixtureLog,
    generatedOn: "2026-12-17",
  };
  it("markdown shows formulas, gap formula and no-send note", () => {
    const md = buildBriefMarkdown(input);
    expect(md).toContain("# Negotiation brief");
    expect(md).toContain("Founder = exit - Investor");
    expect(md).toMatch(/Gap = \$45M - \$\d/);
    expect(md).toContain("Nothing was sent to anyone");
    expect(md).toContain("## Decision log");
  });
  it("html escapes input and is self-contained", () => {
    const html = buildBriefHtml(input);
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).toContain("@media print");
  });
});

describe("formatUsd", () => {
  it("compacts", () => {
    expect(formatUsd(2_500_000)).toBe("$2.5M");
    expect(formatUsd(10_000_000)).toBe("$10M");
    expect(formatUsd(900)).toBe("$900");
    expect(formatUsd(-1_500_000)).toBe("-$1.5M");
  });
});
