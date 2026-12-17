/** RFC 5545 calendar file generator. Client-side, no network. */

export type ReminderEvent = {
  /** Stable id, e.g. the saved offer id. Becomes the UID. */
  id: string;
  summary: string;
  description?: string;
  /** All-day event date, ISO "YYYY-MM-DD". */
  date: string;
  /** Alarms before the date, in days. Default 7, 2 and 1. */
  alarmDaysBefore?: number[];
};

const CRLF = "\r\n";

/** Escape TEXT values (RFC 5545 section 3.3.11). */
export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
}

/** Fold a content line to at most 75 octets per line, never splitting a UTF-8 character (section 3.1). */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let curBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (curBytes + n > limit) {
      out.push(cur);
      cur = "";
      curBytes = 0;
      limit = 74; // continuation lines start with one space
    }
    cur += ch;
    curBytes += n;
  }
  out.push(cur);
  return out.join(CRLF + " ");
}

function compactDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Invalid date "${iso}", expected YYYY-MM-DD`);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) {
    throw new Error(`Invalid date "${iso}"`);
  }
  return m[1] + m[2] + m[3];
}

function nextDay(iso: string): string {
  const [y, mo, d] = iso.split("-").map(Number);
  const next = new Date(Date.UTC(y, mo - 1, d + 1));
  return next.toISOString().slice(0, 10).replace(/-/g, "");
}

function utcStamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function buildIcs(events: ReminderEvent[], now: Date = new Date()): string {
  const lines: string[] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Offer Lens//Offer reminders//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const ev of events) {
    const start = compactDate(ev.date);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.id.replace(/[^A-Za-z0-9._-]/g, "-")}@offer-lens`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${nextDay(ev.date)}`,
      `SUMMARY:${escapeText(ev.summary)}`,
    );
    if (ev.description) lines.push(`DESCRIPTION:${escapeText(ev.description)}`);
    lines.push("TRANSP:TRANSPARENT");
    for (const days of ev.alarmDaysBefore ?? [7, 2, 1]) {
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeText(`${ev.summary} (in ${days} day${days === 1 ? "" : "s"})`)}`,
        `TRIGGER:-P${days}D`,
        "END:VALARM",
      );
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join(CRLF) + CRLF;
}

/** One reminder event for an offer's expiry date. Returns null when the offer has no expiry. */
export function offerExpiryEvent(offer: { id: string; investorName: string; expiryDate: string | null }): ReminderEvent | null {
  if (!offer.expiryDate) return null;
  return {
    id: `offer-${offer.id}-expiry`,
    summary: `Offer from ${offer.investorName} expires`,
    description: "Decide before this date. Ask for an extension in writing if you need more time. Created by Offer Lens on your device.",
    date: offer.expiryDate,
  };
}
