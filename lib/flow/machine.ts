import { Terms } from "@/lib/types";
import type { Compare, ExtractionResult, Lever, PayoutResult } from "@/lib/types";
import { FIELD_LABEL } from "./fields";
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
  | { type: "APPROVE_TERMS"; at: string }
  | { type: "PAYOUT_DONE"; payout: PayoutResult; at: string }
  | { type: "COMPARE_DONE"; compare: Compare; at: string }
  | { type: "NEGOTIATION_DONE"; levers: Lever[]; at: string }
  | { type: "SET_PRIORITIES"; order: PriorityKey[]; at: string }
  | { type: "EDIT_ASK"; id: string; text: string; at: string }
  | { type: "SET_ASK_STATUS"; id: string; status: AskStatus; at: string }
  | { type: "APPROVE_PRIORITIES"; at: string }
  | { type: "EXPORTS_DONE"; at: string }
  | { type: "CHAT_TURN"; question: string; answer: string; attachment?: FileAttachment; at: string };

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
  if (parsed.success) return { ok: true, terms: parsed.data };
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
    case "EXTRACT_FAILED":
      if (s.step !== "extracting") return s;
      return { ...s, step: "input", error: e.message, messages: say(s, { role: "assistant", ...msg.extractFailed(e.message), at: e.at }) };
    case "EXTRACTED": {
      if (s.step !== "extracting") return s;
      const draft: FlowState["draft"] = {};
      for (const [k, f] of Object.entries(e.result.fields)) draft[k as FieldKey] = f.value;
      const low = Object.values(e.result.fields).filter((f) => f.value === null || f.confidence < 0.7).length;
      return {
        ...s,
        step: "checkpoint1",
        extraction: e.result,
        draft,
        messages: say(s, { role: "assistant", ...msg.checkpoint1(low, e.result.source), card: "terms", at: e.at }),
      };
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
        messages: say(s, { role: "assistant", ...msg.termsApproved(), at: e.at }),
      };
    }
    case "PAYOUT_DONE":
      if (s.step !== "payout") return s;
      return { ...s, step: "compare", payout: e.payout, messages: say(s, { role: "assistant", ...msg.payout(e.payout), at: e.at }) };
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
        messages: say(s, { role: "assistant", ...msg.prioritiesApproved(), at: e.at }),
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
          { id: `m${s.messages.length + 2}`, role: "assistant", text: a, chat: true, at: e.at },
        ],
      };
    }
    case "EXPORTS_DONE":
      if (s.step !== "exports" || s.done) return s;
      return { ...s, done: true, messages: say(s, { role: "assistant", ...msg.exports(), card: "exports", at: e.at }) };
  }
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
