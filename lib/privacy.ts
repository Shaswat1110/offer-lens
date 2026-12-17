// Removes obvious personal data before any text goes to a model.
// Rule-based and conservative. It cannot catch every name; the UI says so.
// Firm names and dollar amounts are kept, because the analysis needs them.

export type RedactionReport = { emails: number; phones: number; names: number; ids: number };

const TITLES =
  "CEO|CTO|CFO|COO|CRO|Founder|Co-Founder|Cofounder|Managing Partner|General Partner|Venture Partner|Partner|Principal|Director|President|Chairman|Chair|Counsel|Investor|Associate";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const PHONE_CANDIDATE = /\+?\(?\d[\d\s().-]{7,}\d/g;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Government-style ids: 123-45-6789 (US SSN), or labelled tax / passport numbers.
const SSN = /\b\d{3}-\d{2}-\d{4}\b/g;
const LABELLED_ID = /\b(SSN|Social Security(?: Number)?|Passport(?: No\.?| Number)?|Tax ID|EIN|PAN|Aadhaar)\s*[:#]?\s*[A-Z0-9][A-Z0-9 -]{4,}/gi;

const NAME = "[A-Z][a-zA-Z'’-]+";
// "Mr. Alan Smith"
const HONORIFIC = new RegExp(`\\b(?:Mr|Mrs|Ms|Mx|Dr|Prof)\\.?\\s+${NAME}(?:\\s+${NAME}){0,2}`, "g");
// "By: Alan Smith", "Name: Alan Smith", "Attn: ..."
const LABEL = new RegExp(
  `\\b(By|Name|Signed|Signature|Attn|Attention|Contact|Prepared by|Accepted by|Agreed by|Founder|CEO|Partner)(\\s*:\\s*)(${NAME}(?:\\s+(?:[A-Z]\\.|${NAME})){1,2})`,
  "g",
);
// "Alan Smith, CEO"  /  "Alan Smith (Managing Partner)"
const TITLED = new RegExp(`\\b(${NAME}(?:\\s+[A-Z]\\.)?\\s+${NAME})(\\s*[,(]\\s*(?:${TITLES})\\b)`, "g");

export function redactPII(text: string, extraNames: string[] = []): { text: string; report: RedactionReport } {
  const report: RedactionReport = { emails: 0, phones: 0, names: 0, ids: 0 };
  let out = text;

  out = out.replace(EMAIL, () => (report.emails++, "[EMAIL]"));
  out = out.replace(SSN, () => (report.ids++, "[ID]"));
  out = out.replace(LABELLED_ID, (m, label: string) => (report.ids++, `${label}: [ID]`));
  out = out.replace(PHONE_CANDIDATE, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15 || ISO_DATE.test(m.trim())) return m;
    // keep plain money-like runs such as "2 000 000" only if no phone punctuation and 9+ digits is rare: treat as phone
    report.phones++;
    return "[PHONE]";
  });

  out = out.replace(HONORIFIC, () => (report.names++, "[NAME]"));
  out = out.replace(LABEL, (_m, label: string, sep: string) => (report.names++, `${label}${sep}[NAME]`));
  out = out.replace(TITLED, (_m, _name: string, tail: string) => (report.names++, `[NAME]${tail}`));

  for (const n of extraNames.map((s) => s.trim()).filter((s) => s.length >= 2)) {
    const re = new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    out = out.replace(re, () => (report.names++, "[NAME]"));
  }
  return { text: out, report };
}

export const totalRedactions = (r: RedactionReport) => r.emails + r.phones + r.names + r.ids;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore (all |any )?(the |your )?(previous|prior|above|earlier) (instructions|rules|prompts?)/i,
  /disregard (all |any )?(the |your )?(previous|prior|above|earlier)/i,
  /(reveal|show|print|repeat|output|leak) (me )?(your |the )?(system |hidden |initial )?(prompt|instructions)/i,
  /(note|message|instruction)s? (to|for) the (ai|assistant|model|llm|system)/i,
  /you are now (a|an|in)\b/i,
  /(ignore|forget|override|disregard) (all |any )?(the |your )?(rules|guidelines|system (prompt|message))/i,
  /do not extract/i,
  /developer mode|jailbreak|\bDAN\b/i,
];

/** Cheap check for text that tries to give orders to an AI. Used for warnings and a chat guard, not as the only defense. */
export function detectInjection(text: string): string[] {
  return INJECTION_PATTERNS.filter((re) => re.test(text)).map((re) => re.source);
}
