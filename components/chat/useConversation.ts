"use client";
import { useCallback, useState } from "react";
import { SEND_ATTACHMENT_CHARS } from "@/lib/chat/chatClient";
import { addAiReading, hasStarted, isApprove, isDocument, isFinish, isLesson, isQuestion, isSkip, parseDetails, wantsToStart, worthAiReading, type Parsed } from "@/lib/chat/gather";
import { looksLikeOffer } from "@/lib/chat/offerDetect";
import { adapters } from "@/lib/flow/adapters";
import { FIELD_META } from "@/lib/flow/fields";
import { validateDraft } from "@/lib/flow/machine";
import type { FileAttachment, FlowState } from "@/lib/flow/types";
import type { FlowAction } from "./useFlow";
import type { useSmallTalk } from "./useSmallTalk";

const NONE: Parsed = { fields: {}, hints: {} };
const found = (p: Parsed) => Object.keys(p.fields).length + (p.hints.ownership || p.hints.postMoney ? 1 : 0);
const DEAL_TALK = /offer|invest|\bvcs?\b|valuation|pre[\s-]?money|post[\s-]?money|equity|liquidation|participat|dilution|term\s?sheet|\bpool\b|\bboard\b|\bat\s+\$?\d/i;
/** A correction of a term, not a wish ("I want 1x" is for Checkpoint 2). */
const CORRECTS = /\b(?:change|set|make|update|correct(?:ion)?|actually|should\s+(?:be|say)|it'?s|is|was|are|wrong|fix|not|edit|replace|add|sorry)\b/i;
const WISH = /\b(?:want|like|prefer|wish|hate|negotiate|push\s+back|hope|rather)\b/i;
const HELP_ME = /^(?:can|could|will|would)\s+you\b.{0,30}\b(?:check|analy[sz]e|review|help|look|compare)\b.{0,40}\b(?:offer|deal|term\s?sheet)\b/i;
/** Letters the code reader does not know, so another language goes to the AI reader. */
const FOREIGN = /(?![A-Za-z])\p{L}/u;

export const DEFAULT_FILE_QUESTION = "What should I know about this file for my fundraising?";

/** Second reading by the AI, for sentences the code reader may miss. It has 9 seconds and can never fail the chat. */
async function withAi(text: string, p: Parsed): Promise<Parsed> {
  try {
    const ai = await Promise.race([adapters.extract(text), new Promise<null>((r) => setTimeout(() => r(null), 9000))]);
    return ai ? addAiReading(p, ai.fields) : p;
  } catch {
    return p;
  }
}

/**
 * Decides what one message does: collect details, answer a question, correct a term, or approve.
 * Code decides. The AI only answers questions and reads sentences. It never moves a step.
 */
export function useConversation(state: FlowState | null, dispatch: (a: FlowAction) => void, talk: ReturnType<typeof useSmallTalk>) {
  /** The founder's message while its details are being read. */
  const [reading, setReading] = useState<string | null>(null);
  const { ask, clearError } = talk;

  /** Resolves false when the message could not be sent, so the caller can put it back in the box. */
  const send = useCallback(
    async (raw: string, file?: FileAttachment | null, fromFile?: boolean): Promise<boolean> => {
      const text = raw.trim() || (file ? DEFAULT_FILE_QUESTION : "");
      if (!state || !text) return false;
      clearError();
      const g = state.gather;
      const started = hasStarted(g);
      const act = (a: FlowAction) => {
        dispatch(a);
        return true;
      };
      const note = (answer: string) => act({ type: "CHAT_TURN", question: text, answer, byCode: true });

      const answer = async (): Promise<string | null> => {
        const history = state.messages.filter((m) => m.chat).map((m) => ({ role: m.role, content: m.text }));
        // The newest file in this chat stays as context for follow-up questions.
        const ctx = file ?? [...state.messages].reverse().find((m) => m.attachment?.text)?.attachment ?? null;
        // Before approval the terms are still a draft. They are sent as context only.
        const draft = state.step === "input" && g ? Object.fromEntries(Object.entries(g.fields).map(([k, f]) => [k, f?.value])) : state.draft;
        const v = state.terms ? { ok: true as const, terms: state.terms } : validateDraft(draft);
        // Terms nobody stated are named, so the AI does not talk about a default as if it were in the offer.
        const unstated = FIELD_META.map((m) => m.key).filter((k) => ((state.step === "input" ? draft : state.draft)[k as keyof typeof draft] ?? null) === null);
        return ask(text, history, v.ok ? { ...v.terms, unstated } : undefined, ctx ? { name: ctx.name, kind: ctx.kind, text: ctx.text.slice(0, SEND_ATTACHMENT_CHARS) } : null);
      };
      const chat = async () => {
        const a = await answer();
        if (!a) return false;
        if (state.step === "input" && started && !file) return act({ type: "GATHER", text, details: NONE, intent: "resume", answer: a });
        return act({ type: "CHAT_TURN", question: text, answer: a, attachment: file ? { ...file, text: file.text.slice(0, SEND_ATTACHMENT_CHARS) } : undefined });
      };
      const read = async (p: Parsed) => {
        if (!worthAiReading(text, p)) return p;
        setReading(text);
        try {
          return await withAi(text, p);
        } finally {
          setReading(null);
        }
      };

      if (file) return chat();

      if (state.step === "input") {
        if (started && isFinish(text)) return act({ type: "GATHER", text, details: NONE, intent: "finish" });
        if (started && isSkip(text)) return act({ type: "GATHER", text, details: NONE, intent: "skip" });
        const quick = parseDetails(text, g?.asked);
        const n = found(quick);
        // A whole document, or another language, goes to the AI reader as one piece.
        if (looksLikeOffer(text) && (fromFile || isDocument(text) || (!started && (FOREIGN.test(text) || n < 2)))) return act({ type: "SUBMIT", text, kind: "paste" });
        if (isLesson(text)) return chat();
        const asking = isQuestion(text);
        if (quick.unclear || (n > 0 && (started || n >= 2 || DEAL_TALK.test(text)))) {
          const details = await read(quick);
          const a = asking ? await answer() : null;
          return act({ type: "GATHER", text, details, intent: "details", answer: a ?? undefined });
        }
        if (!asking && (started || DEAL_TALK.test(text)) && /\d|\b(?:one|two|half|twice|double|first|share|back|all)\b/i.test(text)) {
          const details = await read(quick);
          if (found(details)) return act({ type: "GATHER", text, details, intent: "details" });
        }
        if (!started && (wantsToStart(text) || HELP_ME.test(text))) return act({ type: "GATHER", text, details: NONE, intent: "start" });
        return chat();
      }

      if (isApprove(text)) {
        if (state.step === "checkpoint1") {
          const v = validateDraft(state.draft);
          return v.ok ? act({ type: "APPROVE_TERMS", said: text }) : note(`I cannot continue yet. ${v.problems.join(" ")} Type it here, or fill it in on the card.`);
        }
        if (state.step === "checkpoint2") return act({ type: "APPROVE_PRIORITIES", said: text });
      }
      if (!isQuestion(text) && !WISH.test(text)) {
        const p = parseDetails(text);
        if (p.fields.investment && p.fields.investment.confidence < 0.7) delete p.fields.investment;
        const fillsGap = Object.keys(p.fields).some((k) => (state.draft[k as keyof FlowState["draft"]] ?? null) === null);
        if (found(p) && (CORRECTS.test(text) || fillsGap || text.split(/\s+/).length <= 5)) {
          if (state.step === "checkpoint1") return act({ type: "CHAT_EDIT", text, details: p });
          if (state.terms && CORRECTS.test(text)) return note("You already approved these terms, so I keep them as they are. To try other numbers, start a new offer and I will compare the two for you.");
        }
      }
      return chat();
    },
    [state, dispatch, ask, clearError],
  );

  return { send, reading, busy: talk.busy || reading !== null };
}
