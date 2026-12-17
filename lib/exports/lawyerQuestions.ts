import type { Terms } from "@/lib/types";

export type LawyerQuestion = { topic: string; question: string; why: string };

/** Rule-based list. Each question is tied to a term actually present in the offer. */
export function buildLawyerQuestions(t: Terms): LawyerQuestion[] {
  const q: LawyerQuestion[] = [];

  if (t.participation === "full") {
    q.push({
      topic: "Participation",
      question: "Does the investor get its preference back and also share in the remaining proceeds? Can we remove participation or cap it?",
      why: "Full participation pays the investor twice on every exit.",
    });
  } else if (t.participation === "capped") {
    q.push({
      topic: "Participation cap",
      question: `The cap is ${t.capMultiple ?? "unstated"}x. Is it measured on the preference alone or on total proceeds, and at what exit does the investor convert instead?`,
      why: "The wording of the cap decides where the founder payout bends.",
    });
  }
  if (t.liquidationPrefMultiple > 1) {
    q.push({
      topic: "Liquidation preference",
      question: `The preference is ${t.liquidationPrefMultiple}x. Is 1x available, and is it paid before or alongside earlier investors?`,
      why: "Anything above 1x reduces what founders receive at modest exits.",
    });
  } else {
    q.push({
      topic: "Liquidation preference",
      question: "Is the preference senior, pari passu or junior to existing preferred stock? Does it include accrued dividends?",
      why: "Ranking and accruals change the real preference amount.",
    });
  }
  if (t.antiDilution === "full-ratchet" || t.antiDilution === "narrow") {
    q.push({
      topic: "Anti-dilution",
      question: `The offer uses ${t.antiDilution} anti-dilution. Can we move to broad-based weighted average, and which share counts are in the formula?`,
      why: "Full ratchet and narrow-based terms hit founders hardest in a down round.",
    });
  }
  if (t.optionPoolPct > 0) {
    q.push({
      topic: "Option pool",
      question: t.optionPoolInPreMoney
        ? "The pool is created before the investment, so founders carry its dilution. Can it be sized to the hiring plan or created after closing?"
        : "How was the pool size chosen, and can unused shares be returned before the next round?",
      why: "A pool counted in the pre-money lowers the effective valuation.",
    });
  }
  for (const right of t.vetoRights) {
    q.push({
      topic: "Veto right",
      question: `Veto right: "${right}". What exactly requires investor consent, and is there a threshold in dollars or a time limit?`,
      why: "Broad vetoes slow decisions and give the investor leverage in later rounds.",
    });
  }
  if (t.boardSeats && t.boardSeats.investors >= t.boardSeats.founders) {
    q.push({
      topic: "Board control",
      question: `The board is ${t.boardSeats.founders} founder, ${t.boardSeats.investors} investor, ${t.boardSeats.independent} independent. Who picks the independent seat, and can founders keep a majority?`,
      why: "Board majority decides hiring, firing and the next sale.",
    });
  }
  if (t.dividendPct > 0) {
    q.push({
      topic: "Dividends",
      question: `Is the ${t.dividendPct}% dividend cumulative or only when declared? Is it paid in cash or added to the preference?`,
      why: "A cumulative dividend grows the preference every year.",
    });
  }
  q.push(
    {
      topic: "Binding terms",
      question: "Which parts of this term sheet are binding (exclusivity, confidentiality, costs) and which only become binding in the final documents?",
      why: "Exclusivity can stop you from talking to other investors.",
    },
    {
      topic: "Costs",
      question: "Who pays legal fees for both sides, and is there a cap?",
      why: "Fees are often taken from the round.",
    },
  );
  if (t.expiryDate) {
    q.push({
      topic: "Expiry",
      question: `The offer expires on ${t.expiryDate}. Can the deadline be extended in writing so we can compare other offers?`,
      why: "A short deadline limits your options.",
    });
  }
  return q;
}

export function lawyerQuestionsMarkdown(questions: LawyerQuestion[], offerName = "the offer"): string {
  const lines = [`# Questions for my lawyer: ${offerName}`, ""];
  questions.forEach((x, i) => {
    lines.push(`${i + 1}. **${x.topic}.** ${x.question}`, `   - Why it matters: ${x.why}`);
  });
  lines.push("", "_This list is a starting point for a conversation with a qualified lawyer. It is not legal advice._", "");
  return lines.join("\n");
}
