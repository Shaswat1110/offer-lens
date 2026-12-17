import { describe, expect, it } from "vitest";
import { adapters } from "./adapters";
import { buildBrief } from "./brief";
import { createState, decisionLog, isPaused, reduce, validateDraft, type FlowEvent } from "./machine";
import { runStep } from "./runner";
import { SAMPLE_TERM_SHEET } from "./sample";
import type { FlowState } from "./types";

let tick = 0;
const now = () => new Date(Date.UTC(2026, 11, 17, 12, 0, tick++)).toISOString();
const fast = { ...adapters };

async function drive(s: FlowState, a = fast): Promise<FlowState> {
  for (let i = 0; i < 20; i++) {
    const ev = await runStep(s, a, now);
    if (!ev) return s;
    s = reduce(s, ev);
  }
  throw new Error("did not settle");
}

const quick = {
  ...adapters,
  extract: async (t: string) => (await import("./mocks")).mockExtract(t),
};

describe("flow state machine", () => {
  it("runs the fixed order and stops at both checkpoints", async () => {
    let s = createState("a", now());
    expect(s.step).toBe("input");
    s = reduce(s, { type: "SUBMIT", text: SAMPLE_TERM_SHEET, kind: "sample", at: now() });
    expect(s.step).toBe("extracting");
    s = await drive(s, quick);
    expect(s.step).toBe("checkpoint1");
    expect(isPaused(s)).toBe(true);
    // the runner does nothing at a checkpoint
    expect(await runStep(s, quick, now)).toBeNull();

    s = reduce(s, { type: "APPROVE_TERMS", at: now() });
    expect(s.step).toBe("payout");
    s = await drive(s, quick);
    expect(s.step).toBe("checkpoint2");
    expect(isPaused(s)).toBe(true);
    expect(s.asks.length).toBeGreaterThan(0);
    expect(await runStep(s, quick, now)).toBeNull();

    s = reduce(s, { type: "APPROVE_PRIORITIES", at: now() });
    expect(s.step).toBe("exports");
    s = await drive(s, quick);
    expect(s.done).toBe(true);
  });

  it("ignores events that do not fit the step (no skipping)", () => {
    const s = createState("b", now());
    const bad: FlowEvent[] = [
      { type: "APPROVE_TERMS", at: now() },
      { type: "PAYOUT_DONE", payout: { postMoney: 1, investorOwnership: 0, rows: [], assumptions: [] }, at: now() },
      { type: "APPROVE_PRIORITIES", at: now() },
      { type: "EXPORTS_DONE", at: now() },
    ];
    for (const e of bad) expect(reduce(s, e)).toBe(s);
  });

  it("records every edit and approval in the decision log, and blocks edits after approval", async () => {
    let s = reduce(createState("c", now()), { type: "SUBMIT", text: SAMPLE_TERM_SHEET, kind: "sample", at: now() });
    s = await drive(s, quick);
    s = reduce(s, { type: "EDIT_FIELD", key: "liquidationPrefMultiple", to: 1, at: now() });
    s = reduce(s, { type: "EDIT_FIELD", key: "liquidationPrefMultiple", to: 1, at: now() }); // no change, no entry
    expect(decisionLog(s)).toHaveLength(1);
    expect(decisionLog(s)[0]).toMatchObject({ field: "liquidationPrefMultiple", from: 2, to: 1, checkpoint: "terms" });
    s = reduce(s, { type: "APPROVE_TERMS", at: now() });
    expect(s.terms?.liquidationPrefMultiple).toBe(1);
    expect(decisionLog(s).map((e) => e.field)).toEqual(["liquidationPrefMultiple", "approval"]);
    const frozen = reduce(s, { type: "EDIT_FIELD", key: "investment", to: 5, at: now() });
    expect(frozen).toBe(s);
  });

  it("will not approve terms that fail validation", async () => {
    let s = reduce(createState("d", now()), { type: "SUBMIT", text: SAMPLE_TERM_SHEET, kind: "sample", at: now() });
    s = await drive(s, quick);
    s = reduce(s, { type: "EDIT_FIELD", key: "investment", to: null, at: now() });
    expect(validateDraft(s.draft).ok).toBe(false);
    const after = reduce(s, { type: "APPROVE_TERMS", at: now() });
    expect(after.step).toBe("checkpoint1");
    expect(after.checkpoints.terms.status).toBe("waiting");
  });

  it("returns to input with an error when extraction fails", async () => {
    let s = reduce(createState("e", now()), { type: "SUBMIT", text: "hello", kind: "paste", at: now() });
    s = reduce(s, { type: "EXTRACT_FAILED", message: "No terms found.", at: now() });
    expect(s.step).toBe("input");
    expect(s.error).toBe("No terms found.");
  });

  it("checkpoint 2 edits are logged and the brief contains the decision log", async () => {
    let s = reduce(createState("f", now()), { type: "SUBMIT", text: SAMPLE_TERM_SHEET, kind: "sample", at: now() });
    s = await drive(s, quick);
    s = reduce(s, { type: "APPROVE_TERMS", at: now() });
    s = await drive(s, quick);
    s = reduce(s, { type: "SET_PRIORITIES", order: ["control", "downside", "upside"], at: now() });
    s = reduce(s, { type: "SET_PRIORITIES", order: ["control", "control", "upside"], at: now() }); // invalid, ignored
    s = reduce(s, { type: "EDIT_ASK", id: "ask1", text: "Non-participating, 1x", at: now() });
    s = reduce(s, { type: "SET_ASK_STATUS", id: "ask2", status: "dropped", at: now() });
    s = reduce(s, { type: "APPROVE_PRIORITIES", at: now() });
    s = await drive(s, quick);
    const log = decisionLog(s).filter((e) => e.checkpoint === "priorities");
    expect(log.map((e) => e.field)).toEqual(["priority order", "ask: Participation", "ask status: Liquidation preference", "approval"]);
    const brief = buildBrief(s);
    expect(brief).toContain("## Decision log");
    expect(brief).toContain("Non-participating, 1x");
    expect(brief).not.toContain("**Liquidation preference** (");
  });

  it("round-trips through JSON so a refresh keeps the pause", async () => {
    let s = reduce(createState("g", now()), { type: "SUBMIT", text: SAMPLE_TERM_SHEET, kind: "sample", at: now() });
    s = await drive(s, quick);
    const restored = JSON.parse(JSON.stringify(s)) as FlowState;
    expect(isPaused(restored)).toBe(true);
    expect(await runStep(restored, quick, now)).toBeNull();
  });
});

describe("CHAT_TURN (free questions)", () => {
  it("adds messages at Checkpoint 1 and changes nothing else", async () => {
    let s = createState("c", now());
    s = reduce(s, { type: "SUBMIT", text: SAMPLE_TERM_SHEET, kind: "sample", at: now() });
    s = await drive(s, quick);
    expect(s.step).toBe("checkpoint1");
    const before = s;
    const after = reduce(s, { type: "CHAT_TURN", question: "what is a pool?", answer: "A pool is stock set aside.", at: now() });
    expect(after.step).toBe("checkpoint1");
    expect(after.checkpoints).toEqual(before.checkpoints);
    expect(after.draft).toEqual(before.draft);
    expect(after.messages.length).toBe(before.messages.length + 2);
    expect(isPaused(after)).toBe(true);
  });
  it("ignores empty turns", () => {
    const s = createState("d", now());
    expect(reduce(s, { type: "CHAT_TURN", question: " ", answer: "x", at: now() })).toBe(s);
  });
  it("keeps small talk when the offer is submitted after it", () => {
    let s = createState("e", now());
    s = reduce(s, { type: "CHAT_TURN", question: "hi", answer: "Hi! Paste an offer.", at: now() });
    s = reduce(s, { type: "SUBMIT", text: SAMPLE_TERM_SHEET, kind: "sample", at: now() });
    expect(s.step).toBe("extracting");
    expect(s.messages.filter((m) => m.chat).length).toBe(2);
    expect(new Set(s.messages.map((m) => m.id)).size).toBe(s.messages.length);
  });
});
