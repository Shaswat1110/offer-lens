"use client";

import { buildBriefHtml, buildBriefMarkdown, buildIcs, buildLawyerQuestions, lawyerQuestionsMarkdown, offerExpiryEvent, downloadText, openPrintable, type BriefInput } from "@/lib/exports";
import type { Terms } from "@/lib/types";
import { linkBtn } from "./Section";

type Props = { brief: BriefInput; offerId: string; hideMarkdown?: boolean };

/** Quiet text links. Everything is built in the browser and saved to the device. Nothing is sent. */
export function ExportLinks({ brief, offerId, hideMarkdown }: Props) {
  const slug = brief.offerName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "offer";
  const terms: Terms = brief.terms;
  const ev = offerExpiryEvent({ id: offerId, investorName: terms.investorName, expiryDate: terms.expiryDate });
  return (
    <nav aria-label="Downloads" className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <span className="text-xs text-ink-3">Saved to your device only:</span>
      {!hideMarkdown && (
        <button type="button" className={linkBtn} onClick={() => downloadText(`${slug}-brief.md`, "text/markdown", buildBriefMarkdown(brief))}>
          Brief (Markdown)
        </button>
      )}
      <button type="button" className={linkBtn} onClick={() => openPrintable(buildBriefHtml(brief))}>
        Brief (print or PDF)
      </button>
      <button
        type="button"
        className={linkBtn}
        onClick={() => downloadText(`${slug}-lawyer-questions.md`, "text/markdown", lawyerQuestionsMarkdown(buildLawyerQuestions(terms), brief.offerName))}
      >
        Lawyer questions
      </button>
      {ev ? (
        <button type="button" className={linkBtn} onClick={() => downloadText(`${slug}-expiry.ics`, "text/calendar", buildIcs([ev]))}>
          Calendar reminder
        </button>
      ) : (
        <span className="text-xs text-ink-3">No expiry date, so no reminder</span>
      )}
    </nav>
  );
}
