import { formatMoney } from "./fields";
import type { Compare, PayoutResult } from "@/lib/types";
import type { InputKind, Message } from "./types";

type Body = Pick<Message, "text" | "more" | "sources" | "formula">;

/** Fixed wording written by code, not by the AI. AI-written text comes from the adapters. */
export const msg = {
  userInput(text: string, kind: InputKind): string {
    if (kind === "sample") return "Try the sample offer.";
    const preview = text.length > 280 ? `${text.slice(0, 277)}...` : text;
    return kind === "pdf" ? `Uploaded PDF:\n${preview}` : preview;
  },
  extracting(): Body {
    return { text: "Reading the offer and pulling out the key terms. Each term will show the exact sentence it came from." };
  },
  extractFailed(message: string): Body {
    return { text: `I could not read that offer. ${message}`, more: "Try pasting the text of the term sheet, or use the sample." };
  },
  checkpoint1(unsure: number, source: "live" | "saved"): Body {
    const base = unsure
      ? `Checkpoint 1 of 2. I found the terms below. ${unsure} need your eyes, so they are highlighted.`
      : "Checkpoint 1 of 2. I found the terms below. Please check them.";
    return {
      text: `${base} I will wait here until you approve.`,
      more:
        "Nothing is calculated until you approve. Edit any value that looks wrong. Every edit is saved in the decision log." +
        (source === "saved" ? " These terms come from a saved result, not a live AI call." : ""),
    };
  },
  termsApproved(): Body {
    return { text: "Terms approved. Working out what you receive at different sale prices." };
  },
  payout(p: PayoutResult): Body {
    const mid = p.rows[Math.floor(p.rows.length / 2)];
    return {
      text: `The investor would own ${(p.investorOwnership * 100).toFixed(1)}% after the round (post-money ${formatMoney(p.postMoney)}). ${
        mid ? `If the company sells for ${formatMoney(mid.exit)}, you receive ${formatMoney(mid.founderPayout)} (${(mid.founderPct * 100).toFixed(0)}%).` : ""
      }`,
      more: p.assumptions.join(" "),
      formula: mid?.formula,
    };
  },
  compare(c: Compare): Body {
    return { text: c.note, more: c.crossoverExit ? `The two offers pay the same at a sale price of about ${formatMoney(c.crossoverExit)}.` : undefined };
  },
  checkpoint2(count: number): Body {
    return {
      text: count
        ? `Checkpoint 2 of 2. I suggest ${count} ${count === 1 ? "ask" : "asks"}. Rank what matters most to you, then accept or edit each ask. I will wait here.`
        : "Checkpoint 2 of 2. I found nothing major to push back on. Confirm your priorities. I will wait here.",
      more: "The ranking sets the order of the asks in your brief. You decide what to send. This app never contacts the investor.",
    };
  },
  prioritiesApproved(): Body {
    return { text: "Priorities approved. Building your brief." };
  },
  exports(): Body {
    return {
      text: "Your brief is ready. It includes the terms you approved, the payout table, your asks and the decision log.",
      more: "Lawyer questions and a calendar reminder arrive with the exports module.",
    };
  },
};
