import { formatMoney } from "./fields";
import type { Compare, PayoutResult } from "@/lib/types";
import type { Verdict } from "@/lib/verdict";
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
    return { text: `I could not read that offer. ${message}`, more: "You can also just type what you know, for example: they invest $2M at $8M pre-money. I will ask for the rest." };
  },
  checkpoint1(unsure: number, source: "live" | "saved", gaps: string[] = []): Body {
    const base = unsure
      ? `Checkpoint 1 of 2. I found the terms below. ${unsure} need your eyes, so they are highlighted.`
      : "Checkpoint 1 of 2. I found the terms below. Please check them.";
    return {
      text: `${base}${gaps.length ? ` I could not find: ${gaps.join(" and ").toLowerCase()}. Type it here in the chat, or in the card.` : ""} I will wait here until you approve.`,
      more:
        "Nothing is calculated until you approve. Edit any value that looks wrong. Every edit is saved in the decision log." +
        (source === "saved" ? " These terms come from a saved result, not a live AI call." : ""),
    };
  },
  checkpoint1Typed(gaps: string[]): Body {
    return {
      text: `Checkpoint 1 of 2. That is enough to work with. Please check what I noted, then approve.${gaps.length ? ` You did not mention: ${gaps.join(", ").toLowerCase()}. These are optional.` : ""}`,
      more: 'To add or correct something, type it here, for example "the valuation is 9m" or "board is 2 founders, 1 investor". You can also edit the card. Nothing is calculated until you approve.',
    };
  },
  termsApproved(): Body {
    return { text: "Terms approved. Checking them and working out what you receive at different sale prices." };
  },
  verdict(v: Verdict): Body {
    return { text: v.level === "fair" ? "Here is what I think of this offer." : "Here is what I think of this offer, and what I would change." };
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
      more: "Download the brief, the questions for your lawyer, and a calendar reminder if the offer has an expiry date.",
    };
  },
};
