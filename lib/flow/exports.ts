import { buildIcs, buildLawyerQuestions, lawyerQuestionsMarkdown, offerExpiryEvent, type ReminderEvent } from "@/lib/exports";
import type { FlowState } from "./types";

/** File builders for the exports card. Pure functions: same state in, same text out. */

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function today(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** Questions for a lawyer, from the confirmed terms. Includes the asks chosen at Checkpoint 2. Null before terms are confirmed. */
export function buildLawyerFile(s: FlowState): string | null {
  if (!s.terms) return null;
  const questions = buildLawyerQuestions(s.terms);
  let md = lawyerQuestionsMarkdown(questions, s.terms.investorName || s.title);

  const asks = s.asks.filter((a) => a.status !== "dropped");
  if (asks.length) {
    const ordered = [...asks].sort((x, y) => s.priorities.indexOf(x.category) - s.priorities.indexOf(y.category));
    const block = ["## Changes I plan to ask for", "", "Please check that each one can be written into the final documents.", ""];
    ordered.forEach((a, i) => block.push(`${i + 1}. **${a.term}.** ${a.text}`));
    block.push("");
    // insert before the closing disclaimer so the note stays last
    const marker = "_This list is a starting point";
    const at = md.indexOf(marker);
    md = at >= 0 ? md.slice(0, at) + block.join("\n") + "\n" + md.slice(at) : md + "\n" + block.join("\n");
  }
  return md;
}

/** Reminder events for the negotiation window. Only dates that are still ahead of `now` are kept. */
export function buildReminderEvents(s: FlowState, now: Date = new Date()): ReminderEvent[] {
  const t = s.terms;
  if (!t?.expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(t.expiryDate)) return [];
  const todayIso = today(now);
  const events: ReminderEvent[] = [];
  const expiry = offerExpiryEvent({ id: s.id, investorName: t.investorName || "the investor", expiryDate: t.expiryDate });
  if (expiry && t.expiryDate >= todayIso) events.push(expiry);
  const asks = s.asks.filter((a) => a.status !== "dropped");
  const askLine = asks.length ? ` Your asks: ${asks.map((a) => a.term).join(", ")}.` : "";
  const steps: { offset: number; key: string; summary: string; description: string }[] = [
    { offset: -7, key: "lawyer", summary: "Send term sheet questions to your lawyer", description: "Share the lawyer questions file and ask for a first review." },
    { offset: -4, key: "counter", summary: "Send your counter-proposal", description: `Send your asks to ${t.investorName || "the investor"} in writing.${askLine}` },
  ];
  for (const st of steps) {
    const date = addDays(t.expiryDate, st.offset);
    if (date >= todayIso) events.push({ id: `${s.id}-${st.key}`, summary: st.summary, description: st.description, date, alarmDaysBefore: [1] });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/** .ics text, or null when there is no future date to remind about. */
export function buildCalendarFile(s: FlowState, now: Date = new Date()): string | null {
  const events = buildReminderEvents(s, now);
  return events.length ? buildIcs(events, now) : null;
}
