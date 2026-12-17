import type { Checkpoint, Compare, ExtractionResult, Lever, PayoutResult, Terms } from "@/lib/types";

/** Fixed order. The AI never picks or skips a step. */
export const STEP_ORDER = [
  "input",
  "extracting",
  "checkpoint1",
  "payout",
  "compare",
  "negotiation",
  "checkpoint2",
  "exports",
] as const;
export type FlowStep = (typeof STEP_ORDER)[number];

/** Steps where the chat stops and waits for the founder. */
export const WAITING_STEPS: FlowStep[] = ["input", "checkpoint1", "checkpoint2"];

export type FieldKey = keyof ExtractionResult["fields"];
export type PriorityKey = "control" | "downside" | "upside";
export const DEFAULT_PRIORITIES: PriorityKey[] = ["downside", "control", "upside"];

export type AskStatus = "suggested" | "accepted" | "edited" | "dropped";
export type Ask = {
  id: string;
  term: string;
  change: string;
  verdict: Lever["verdict"];
  category: PriorityKey;
  text: string; // what the founder will ask for (editable)
  status: AskStatus;
  founderGainAtExit: Record<number, number>;
};

/** A file the founder attached to a question. Only the text is kept (clipped), never the file. */
export type FileAttachment = { name: string; kind: string; size: number; text: string; truncated?: boolean; pages?: number };

export type MessageCard = "terms" | "priorities" | "exports";
export type Message = {
  id: string;
  role: "user" | "assistant";
  text: string; // short; always visible
  more?: string; // behind "Expand"
  sources?: { label: string; quote: string }[]; // behind "Show sources"
  formula?: string; // behind "Show formula"
  card?: MessageCard;
  /** Free Q&A with the assistant (not a flow step). Saved with the offer. */
  chat?: boolean;
  /** File attached to this question. It adds context only; it never changes the flow. */
  attachment?: FileAttachment;
  at: string;
};

export type InputKind = "paste" | "sample" | "pdf";

export type FlowState = {
  version: 1;
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  step: FlowStep;
  done: boolean;
  error?: string;
  rawText: string;
  inputKind: InputKind;
  extraction?: ExtractionResult;
  draft: Partial<Record<FieldKey, unknown>>;
  terms?: Terms;
  payout?: PayoutResult;
  compare?: Compare;
  levers?: Lever[];
  priorities: PriorityKey[];
  asks: Ask[];
  checkpoints: { terms: Checkpoint; priorities: Checkpoint };
  messages: Message[];
};

export type Preferences = { length: "short" | "detailed"; tone: "plain" | "formal" };
export const DEFAULT_PREFS: Preferences = { length: "short", tone: "plain" };

export type DecisionEntry = Checkpoint["edits"][number] & { checkpoint: Checkpoint["id"] };
