import { Terms } from "@/lib/types";
import type { Compare, ExtractionResult, Lever, PayoutResult } from "@/lib/types";
import { FIELD_LABEL } from "./fields";
import { describeValue, EMPTY_GATHER, fieldLabel, hasRequired, isReady, mergeDetails, missing, nextReply, skipAsked, toExtraction, type Parsed } from "@/lib/chat/gather";
import { assessOffer, knownTerms } from "@/lib/verdict";
import { msg } from "./messages";
import {
  DEFAULT_PRIORITIES,
  type Ask,
  type AskStatus,
  type DecisionEntry,
  type FieldKey,
  type FileAttachment,
  type FlowState,
  type InputKind,
  type Message,
  type PriorityKey,
} from "./types";

export type FlowEvent =
  | { type: "SUBMIT"; text: string; kind: InputKind; at: string }
  | { type: "EXTRACTED"; result: ExtractionResult; at: string }
  | { type: "EXTRACT_FAILED"; message: string; at: string }
  | { type: "EDIT_FIELD"; key: FieldKey; to: unknown; at: string }
  /** The founder gave details in conversation. `details` holds only what they said. The reducer decides what is still missing. */
  | { type: "GATHER"; text: string; details: Parsed; intent: "details" | "skip" | "finish" | "start" | "resume"; answer?: string; at: string }
  /** The founder corrected a term at Checkpoint 1 by typing it. */
  | { type: "CHAT_EDIT"; text: string; details: Parsed; at: string }
  | { type: "APPROVE_TERMS"; said?: string; at: string }
  | { type: "PAYOUT_DONE"; payout: PayoutResult; at: string }
  | { type: "COMPARE_DONE"; compare: Compare; at: string }
  | { type: "NEGOTIATION_DONE"; levers: Lever[]; at: string }
  | { type: "SET_PRIORITIES"; order: PriorityKey[]; at: string }
  | { type: "EDIT_ASK"; id: string; text: string; at: string }
  | { type: "SET_ASK_STATUS"; id: string; status: AskStatus; at: string }
  | { type: "APPROVE_PRIORITIES"; said?: string; at: string }
  | { type: "EXPORTS_DONE"; at: string }
  | { type: "CHAT_TURN"; question: string; answer: string; byCode?: boolean; attachment?: FileAttachment; at: string };

export function createState(id: string, at: string): FlowState {
  return {
    version: 1,
    id,
    title: "New offer",
    createdAt: at,
    updatedAt: at,
    step: "input",
    done: false,
    rawText: "",
    inputKind: "paste",
    draft: {},
    priorities: [...DEFAULT_PRIORITIES],
    asks: [],
    checkpoints: {
      terms: { id: "terms", status: "waiting", edits: [] },
      priorities: { id: "priorities", status: "waiting", edits: [] },
    },
    messages: [],
  };
}

/** Build the Terms input from the founder's draft. Null means "not found", so it is left out. */
export function draftToTermsInput(draft: FlowState["draft"]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(draft)) if (v !== null && v !== undefined) out[k] = v;
  return out;
}

export function validateDraft(draft: FlowState["draft"]): { ok: true; terms: Terms } | { ok: false; problems: string[] } {
  const parsed = Terms.safeParse(draftToTermsInput(draft));
  if (parsed.success) {
    const t = parsed.data;
    const share = t.investment / (t.investment + t.preMoneyValuation);
    if (t.optionPoolPct >= 1 || (t.optionPoolInPreMoney && share + t.optionPoolPct >= 1))
      return { ok: false, problems: [`${FIELD_LABEL.optionPoolPct} is not possible: with the investor's ${Math.round(share * 100)}% it leaves nothing for the founders.`] };
    return { ok: true, terms: t };
  }
  const problems = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "")))].map(
    (k) => `${FIELD_LABEL[k] ?? k} is missing or not valid.`,
  );
  return { ok: false, problems };
}

export function categorize(term: string): PriorityKey {
  const t = term.toLowerCase();
  if (/board|veto|control|vote|governance/.test(t)) return "control";
  if (/option|pool|valuation|cap\b|upside|dividend/.test(t)) return "upside";
  return "downside"; // liquidation, participation, anti-dilution
}

function pushEdit(s: FlowState, id: "terms" | "priorities", field: string, from: unknown, to: unknown, at: string): FlowState["checkpoints"] {
  return { ...s.checkpoints, [id]: { ...s.checkpoints[id], edits: [...s.checkpoints[id].edits, { field, from, to, at }] } };
}

function approve(s: FlowState, id: "terms" | "priorities", at: string): FlowState["checkpoints"] {
  const c = pushEdit(s, id, "approval", "waiting", "approved", at);
  return { ...c, [id]: { ...c[id], status: "approved" } };
}

function say(s: FlowState, m: Omit<FlowState["messages"][number], "id">): FlowState["messages"] {
  return [...s.messages, { ...m, id: `m${s.messages.length + 1}` }];
}

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * The only way state changes. An event that does not fit the current step is ignored,
 * so no caller (and no AI output) can skip or reorder a step or pass a checkpoint.
 */
export function reduce(s: FlowState, e: FlowEvent): FlowState {
  const next = step(s, e);
  return next === s ? s : { ...next, updatedAt: e.at };
}

function step(s: FlowState, e: FlowEvent): FlowState {
  switch (e.type) {
    case "SUBMIT": {
      if (s.step !== "input" || !e.text.trim()) return s;
      const text = e.text.trim();
      return {
        ...s,
        step: "extracting",
        error: undefined,
        rawText: text,
        inputKind: e.kind,
        title: titleFrom(text),
        messages: [
          ...s.messages,
          { id: `m${s.messages.length + 1}`, role: "user", text: msg.userInput(text, e.kind), at: e.at },
          { id: `m${s.messages.length + 2}`, role: "assistant", ...msg.extracting(), at: e.at },
        ],
      };
    }
    case "GATHER":
      return gather(s, e);
    case "EXTRACT_FAILED":
      if (s.step !== "extracting") return s;
      return { ...s, step: "input", error: e.message, messages: say(s, { role: "assistant", ...msg.extractFailed(e.message), at: e.at }) };
    case "EXTRACTED": {
      if (s.step !== "extracting") return s;
      const draft: FlowState["draft"] = {};
      for (const [k, f] of Object.entries(e.result.fields)) draft[k as FieldKey] = f.value;
      // A cap only matters when participation is capped, so a missing cap is not counted otherwise.
      const low = Object.entries(e.result.fields).filter(([k, f]) => (f.value === null || f.confidence < 0.7) && !(k === "capMultiple" && f.value === null && draft.participation !== "capped")).length;
      return {
        ...s,
        step: "checkpoint1",
        extraction: e.result,
        draft,
        messages: say(s, { role: "assistant", ...msg.checkpoint1(low, e.result.source, requiredGaps(draft)), card: "terms", at: e.at }),
      };
    }
    case "CHAT_EDIT": {
      if (s.step !== "checkpoint1" || s.checkpoints.terms.status !== "waiting") return s;
      const before = { fields: Object.fromEntries(Object.entries(s.draft).map(([k, value]) => [k, { value, quote: null, confidence: 1 }])), skipped: [], hints: {} };
      const after = mergeDetails(before, e.details);
      const changed = (Object.keys(after.fields) as FieldKey[]).filter((k) => !same(s.draft[k] ?? null, after.fields[k]?.value ?? null));
      if (!changed.length) return s;
      const next = changed.reduce((x, key) => step(x, { type: "EDIT_FIELD", key, to: after.fields[key]!.value, at: e.at }), s);
      const was = (k: FieldKey) => ((s.draft[k] ?? null) === null ? "not set" : describeValue(k, s.draft[k]));
      const lines = changed.map((k) => `- ${fieldLabel(k)}: ${was(k)} -> **${describeValue(k, after.fields[k]!.value)}**`);
      const problems = validateDraft(next.draft);
      const tail = problems.ok ? "It is in the decision log. Type \"approve\" or press the button when the terms look right." : problems.problems.join(" ");
      return { ...next, messages: talk(next, e.text, [`Updated:\n\n${lines.join("\n")}\n\n${tail}`], e.at) };
    }
    case "EDIT_FIELD": {
      if (s.step !== "checkpoint1" || s.checkpoints.terms.status !== "waiting") return s;
      const from = s.draft[e.key] ?? null;
      if (same(from, e.to)) return s;
      return {
        ...s,
        draft: { ...s.draft, [e.key]: e.to },
        checkpoints: pushEdit(s, "terms", e.key, from, e.to, e.at),
      };
    }
    case "APPROVE_TERMS": {
      if (s.step !== "checkpoint1" || s.checkpoints.terms.status !== "waiting") return s;
      const v = validateDraft(s.draft);
      if (!v.ok) return s;
      return {
        ...s,
        step: "payout",
        terms: v.terms,
        checkpoints: approve(s, "terms", e.at),
        messages: say(e.said ? { ...s, messages: say(s, { role: "user", text: e.said, chat: true, at: e.at }) } : s, { role: "assistant", ...msg.termsApproved(), at: e.at }),
      };
    }
    case "PAYOUT_DONE": {
      if (s.step !== "payout") return s;
      // The opinion comes first, then the numbers behind it.
      const told = s.terms ? { ...s, messages: say(s, { role: "assistant", ...msg.verdict(assessOffer(s.terms, knownTerms(s.draft))), card: "verdict", at: e.at }) } : s;
      return { ...s, step: "compare", payout: e.payout, messages: say(told, { role: "assistant", ...msg.payout(e.payout), card: "payout", at: e.at }) };
    }
    case "COMPARE_DONE":
      if (s.step !== "compare") return s;
      return { ...s, step: "negotiation", compare: e.compare, messages: say(s, { role: "assistant", ...msg.compare(e.compare), at: e.at }) };
    case "NEGOTIATION_DONE": {
      if (s.step !== "negotiation") return s;
      const asks: Ask[] = e.levers.map((l, i) => ({
        id: `ask${i + 1}`,
        term: l.term,
        change: l.change,
        verdict: l.verdict,
        category: categorize(l.term),
        text: l.change,
        status: "suggested",
        founderGainAtExit: l.founderGainAtExit,
      }));
      return {
        ...s,
        step: "checkpoint2",
        levers: e.levers,
        asks,
        messages: say(s, { role: "assistant", ...msg.checkpoint2(asks.length), card: "priorities", at: e.at }),
      };
    }
    case "SET_PRIORITIES": {
      if (s.step !== "checkpoint2" || s.checkpoints.priorities.status !== "waiting") return s;
      if (e.order.length !== 3 || new Set(e.order).size !== 3 || same(e.order, s.priorities)) return s;
      return { ...s, priorities: e.order, checkpoints: pushEdit(s, "priorities", "priority order", s.priorities, e.order, e.at) };
    }
    case "EDIT_ASK": {
      if (s.step !== "checkpoint2" || s.checkpoints.priorities.status !== "waiting") return s;
      const a = s.asks.find((x) => x.id === e.id);
      if (!a || a.text === e.text.trim() || !e.text.trim()) return s;
      return {
        ...s,
        asks: s.asks.map((x) => (x.id === e.id ? { ...x, text: e.text.trim(), status: "edited" } : x)),
        checkpoints: pushEdit(s, "priorities", `ask: ${a.term}`, a.text, e.text.trim(), e.at),
      };
    }
    case "SET_ASK_STATUS": {
      if (s.step !== "checkpoint2" || s.checkpoints.priorities.status !== "waiting") return s;
      const a = s.asks.find((x) => x.id === e.id);
      if (!a || a.status === e.status) return s;
      return {
        ...s,
        asks: s.asks.map((x) => (x.id === e.id ? { ...x, status: e.status } : x)),
        checkpoints: pushEdit(s, "priorities", `ask status: ${a.term}`, a.status, e.status, e.at),
      };
    }
    case "APPROVE_PRIORITIES": {
      if (s.step !== "checkpoint2" || s.checkpoints.priorities.status !== "waiting") return s;
      return {
        ...s,
        step: "exports",
        checkpoints: approve(s, "priorities", e.at),
        messages: say(e.said ? { ...s, messages: say(s, { role: "user", text: e.said, chat: true, at: e.at }) } : s, { role: "assistant", ...msg.prioritiesApproved(), at: e.at }),
      };
    }
    case "CHAT_TURN": {
      // Free Q&A. It only adds two messages. It never moves the step or touches a checkpoint.
      const q = e.question.trim();
      const a = e.answer.trim();
      if (!q || !a) return s;
      return {
        ...s,
        messages: [
          ...keepRecentAttachments(s.messages),
          { id: `m${s.messages.length + 1}`, role: "user", text: q, chat: true, ...(e.attachment ? { attachment: e.attachment } : {}), at: e.at },
          { id: `m${s.messages.length + 2}`, role: "assistant", text: a, chat: true, ...(e.byCode ? { byCode: true } : {}), at: e.at },
        ],
      };
    }
    case "EXPORTS_DONE":
      if (s.step !== "exports" || s.done) return s;
      return { ...s, done: true, messages: say(s, { role: "assistant", ...msg.exports(), card: "exports", at: e.at }) };
  }
}

function requiredGaps(draft: FlowState["draft"]): string[] {
  return (["investment", "preMoneyValuation"] as const).filter((k) => (draft[k] ?? null) === null).map((k) => FIELD_LABEL[k]);
}

/** Adds one founder message and the replies to it. */
function talk(s: FlowState, text: string, replies: (string | (Partial<Message> & { text: string }))[], at: string): Message[] {
  const base = s.messages.length;
  return [
    ...s.messages,
    { id: `m${base + 1}`, role: "user", text: text.trim(), chat: true, at },
    ...replies.map((r, i) => ({ id: `m${base + 2 + i}`, role: "assistant" as const, chat: true, byCode: true, at, ...(typeof r === "string" ? { text: r } : r) })),
  ];
}

/** One turn of collecting details. Moves to Checkpoint 1 only when the investment and valuation are known. */
function gather(s: FlowState, e: Extract<FlowEvent, { type: "GATHER" }>): FlowState {
  if (s.step !== "input" || !e.text.trim()) return s;
  let g = s.gather ?? EMPTY_GATHER;
  const old = g;
  let blocked = false;
  if (e.intent === "skip") {
    g = skipAsked(g);
    blocked = !!g.asked && !g.skipped.includes(g.asked);
  } else if (e.intent === "finish") {
    if (hasRequired(g)) g = { ...g, skipped: [...new Set([...g.skipped, ...missing(g)])] };
    else blocked = true;
  } else g = mergeDetails(g, e.details);
  const changed = (Object.keys(g.fields) as FieldKey[]).filter((k) => !same(old.fields[k]?.value ?? null, g.fields[k]?.value ?? null));
  const answer = e.answer?.trim() ? [{ text: e.answer.trim(), byCode: false }] : [];
  const rawText = [s.rawText, e.text.trim()].filter(Boolean).join("\n").slice(-8000);
  const r = nextReply(g, changed, { skipped: e.intent === "skip", resume: !!answer.length, unclear: e.details.unclear, blocked, start: e.intent === "start" });
  const name = g.fields.investorName?.value;
  const amount = g.fields.investment?.value;
  const title = typeof name === "string" && name ? `Offer from ${name}` : typeof amount === "number" ? `Offer of ${describeValue("investment", amount)}` : "Offer by chat";
  if (!isReady(g)) return { ...s, error: undefined, inputKind: "chat", title, rawText, gather: { ...g, asked: r.asked }, messages: talk(s, e.text, [...answer, { text: r.text, replies: r.replies }], e.at) };

  const extraction = toExtraction(g);
  const draft: FlowState["draft"] = {};
  for (const [k, f] of Object.entries(extraction.fields)) draft[k as FieldKey] = f.value;
  const gaps = (Object.keys(extraction.fields) as FieldKey[]).filter((k) => extraction.fields[k].value === null && k !== "capMultiple" && k !== "optionPoolInPreMoney");
  return {
    ...s,
    error: undefined,
    step: "checkpoint1",
    inputKind: "chat",
    title,
    rawText,
    gather: { ...g, asked: undefined },
    extraction,
    draft,
    messages: talk(s, e.text, [...answer, ...(r.text ? [r.text] : []), { ...msg.checkpoint1Typed(gaps.map(fieldLabel)), card: "terms" }], e.at),
  };
}

const KEEP_ATTACHMENT_TEXT = 3;
/** Keeps the saved size small: only the 3 newest attachments keep their text (the name stays on the older ones). */
function keepRecentAttachments(messages: Message[]): Message[] {
  const withFile = messages.filter((m) => m.attachment?.text);
  const drop = new Set(withFile.slice(0, Math.max(0, withFile.length - (KEEP_ATTACHMENT_TEXT - 1))).map((m) => m.id));
  return drop.size ? messages.map((m) => (drop.has(m.id) && m.attachment ? { ...m, attachment: { ...m.attachment, text: "" } } : m)) : messages;
}

function titleFrom(text: string): string {
  const first = text.split(/\r?\n/).find((l) => l.trim())?.trim() ?? "Offer";
  return first.length > 60 ? `${first.slice(0, 57)}...` : first;
}

/** Decision log: every founder edit and approval, oldest first. */
export function decisionLog(s: FlowState): DecisionEntry[] {
  return [
    ...s.checkpoints.terms.edits.map((e) => ({ ...e, checkpoint: "terms" as const })),
    ...s.checkpoints.priorities.edits.map((e) => ({ ...e, checkpoint: "priorities" as const })),
  ].sort((a, b) => a.at.localeCompare(b.at));
}

/** Is the chat stopped, waiting for the founder? */
export function isPaused(s: FlowState): boolean {
  return (
    (s.step === "checkpoint1" && s.checkpoints.terms.status === "waiting") ||
    (s.step === "checkpoint2" && s.checkpoints.priorities.status === "waiting")
  );
}
