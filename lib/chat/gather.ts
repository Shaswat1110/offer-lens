// Collects offer terms from normal conversation ("they offer $2M at $8M pre, 1x non-participating").
// Pure code: no AI call, no quota. The caller may add an AI reading for what this parser misses.
// Every value keeps the founder's own words as its quote, so Checkpoint 1 can show where it came from.
import type { ExtractionResult } from "@/lib/types";
import { FIELD_META, formatField } from "@/lib/flow/fields";
import type { FieldKey, GatherState } from "@/lib/flow/types";

export type Found = { value: unknown; quote: string | null; confidence: number; note?: string };
export type Details = Partial<Record<FieldKey, Found>>;
export type Hints = { postMoney?: number; ownership?: number; quote?: string };
export type Parsed = { fields: Details; hints: Hints; unclear?: string };

export const EMPTY_GATHER: GatherState = { fields: {}, skipped: [], hints: {} };

/** What the chart needs, in the order we ask. The first two are required. */
export const ASK_ORDER = ["investment", "preMoneyValuation", "liquidationPrefMultiple", "participation", "capMultiple", "optionPoolPct"] as const satisfies readonly FieldKey[];
type AskKey = (typeof ASK_ORDER)[number];
const REQUIRED: FieldKey[] = ["investment", "preMoneyValuation"];

const PLAIN: Partial<Record<FieldKey, string>> = {
  investment: "how much they invest",
  preMoneyValuation: "the valuation",
  liquidationPrefMultiple: "the liquidation preference",
  participation: "participation",
  capMultiple: "the participation cap",
  optionPoolPct: "the option pool",
};

const QUESTION: Record<AskKey, { text: string; replies: string[] }> = {
  investment: { text: "How much money do they want to invest? For example: $2M.", replies: [] },
  preMoneyValuation: { text: "What valuation do they offer? Pre-money, post-money, or the share they want (like 20%) all work.", replies: ["I don't know"] },
  liquidationPrefMultiple: { text: "What is the liquidation preference? It is how many times their money the investor gets back before you. 1x is the most common.", replies: ["1x", "1.5x", "2x", "I don't know"] },
  participation: { text: "Is it participating? Participating means they take their money back first and then also share in the rest.", replies: ["Non-participating", "Fully participating", "Participating with a cap", "I don't know"] },
  capMultiple: { text: "What is the cap on participation? For example: 3x their money in total.", replies: ["2x cap", "3x cap", "I don't know"] },
  optionPoolPct: { text: "How big is the option pool they ask for? For example: 10%.", replies: ["No pool", "10%", "15%", "I don't know"] },
};

/** What the math uses when the founder does not know. Shown to the founder, never hidden. */
const FALLBACK: Partial<Record<FieldKey, string>> = {
  liquidationPrefMultiple: "The math will use 1x until you change it.",
  participation: "The math will use non-participating until you change it.",
  optionPoolPct: "The math will use no new pool until you change it.",
};

// ---------- small readers ----------

const UNIT: Record<string, number> = { k: 1e3, thousand: 1e3, lakh: 1e5, lakhs: 1e5, m: 1e6, mm: 1e6, mil: 1e6, mill: 1e6, mn: 1e6, million: 1e6, millions: 1e6, cr: 1e7, crore: 1e7, crores: 1e7, b: 1e9, bn: 1e9, billion: 1e9 };
const MONEY = /(?:([$€£₹]|\busd|\beur|\bgbp|\binr|\brs\.?)\s?)?(\d+(?:,\d+)*(?:\.\d+)?)(?:\s?(thousand|lakhs?|millions?|crores?|billion|mill?|mm|mn|bn|cr|[kmb])\b)?(?!\s?%|\s?x\b|[\d/])/gi;
const WORD_NUM: Record<string, number> = { zero: 0, no: 0, one: 1, a: 1, two: 2, three: 3, four: 4, five: 5 };
const num = (s: string) => (s.toLowerCase() in WORD_NUM ? WORD_NUM[s.toLowerCase()] : Number(s));

/** The founder's sentence around a match, short enough to show as a quote. */
function quoteAt(text: string, i: number): string {
  const start = Math.max(text.lastIndexOf("\n", i), text.lastIndexOf(". ", i), text.lastIndexOf(";", i)) + 1;
  const ends = ["\n", ". ", ";"].map((c) => text.indexOf(c, i)).filter((x) => x >= 0);
  const q = text.slice(start, ends.length ? Math.min(...ends) : undefined).trim();
  return q.length > 180 ? `${q.slice(0, 177)}...` : q;
}

type Money = { value: number; at: number; end: number; strong: boolean };
function moneyIn(text: string): Money[] {
  const out: Money[] = [];
  for (const m of text.matchAll(MONEY)) {
    const n = Number(m[2].replace(/,/g, ""));
    if (!Number.isFinite(n)) continue;
    const mult = m[3] ? UNIT[m[3].toLowerCase()] : 1;
    const value = n * mult;
    out.push({ value, at: m.index, end: m.index + m[0].length, strong: !!(m[1] || m[3]) && value >= 1000 });
  }
  // "$2M at 8 pre" and "2 on 10 post": a bare number beside a clear one, next to a valuation word, is in millions.
  return out;
}

const PRE = /pre[\s-]?money|\bpre\b/i;
const POST = /post[\s-]?money|\bpost\b/i;
const VAL = /valuation|valued|valuing|valu(?:e|es)\b|\bworth\b/i;
const INV = /invest|\bputs?\b|putting|offer|rais(?:e|ing)|check|cheque|ticket|\bround|giv(?:e|ing)|\bfor\s+\d+(?:\.\d+)?\s?%|purchase|amount|funding/i;
const NOT_DEAL = /\b(?:exit|sell|sold|sale|revenue|arr|mrr|burn|runway|salary|debt|profit|sales|acquir|per share|price|raised|last (?:year|round)|previous|already)\w*/i;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function dateIn(t: string): { iso: string; at: number } | null {
  const iso = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const ok = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= 31;
  const fmt = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if (iso && ok(+iso[1], +iso[2], +iso[3])) return { iso: iso[0], at: iso.index ?? 0 };
  const M = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
  const a = t.match(new RegExp(`\\b${M}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "i"));
  if (a) return { iso: fmt(+a[3], MONTHS.indexOf(a[1].toLowerCase()) + 1, +a[2]), at: a.index ?? 0 };
  const b = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${M}\\.?,?\\s+(\\d{4})\\b`, "i"));
  if (b) return { iso: fmt(+b[3], MONTHS.indexOf(b[2].toLowerCase()) + 1, +b[1]), at: b.index ?? 0 };
  return null;
}

/**
 * Reads every detail in one message. `asked` is the detail we asked for last, so a bare "2M" or "1" is understood.
 */
export function parseDetails(input: string, asked?: FieldKey | null): Parsed {
  const text = (input ?? "").replace(/[\u0000]/g, "").slice(0, 4000);
  const f: Details = {};
  const hints: Hints = {};
  let unclear: string | undefined;
  const set = (k: FieldKey, value: unknown, at: number, confidence = 0.95, note?: string) => {
    if (!(k in f)) f[k] = { value, quote: quoteAt(text, at), confidence, ...(note ? { note } : {}) };
  };
  const whole = text.trim();
  const short = whole.split(/\s+/).length <= 6;

  // Expiry first, and blank it out so "15 January 2027" is not read as money.
  const date = dateIn(text);
  let t = text;
  if (date) {
    if (/expir|valid|until|\bby\b|deadline|lapse|open till|open until/i.test(text) || asked === "expiryDate") set("expiryDate", date.iso, date.at);
    t = t.replace(/\b\d{4}-\d{2}-\d{2}\b/, (x) => " ".repeat(x.length)).replace(/\b(19|20)\d{2}\b/g, "    ");
  }

  // ---- money: look at the words around each amount ----
  const all = moneyIn(t);
  const money = all.filter((m) => m.strong || m.value >= 10_000);
  let dealMoney = 0;
  money.forEach((m, i) => {
    const prevEnd = i > 0 ? money[i - 1].end : 0;
    const nextAt = i + 1 < money.length ? money[i + 1].at : t.length;
    const before = t.slice(Math.max(prevEnd, m.at - 45), m.at).split(/[;\n]|\.\s/).pop() ?? "";
    const after = t.slice(m.end, Math.min(nextAt, m.end + 45)).split(/[;\n]|\.\s/)[0];
    // Words right after the amount belong to it, but not past a comma or "at", "on", "and".
    const near = after.split(/,|\b(?:at|on|and|with|from|for)\b(?!\s+\d+(?:\.\d+)?\s?%)/i)[0];
    const afterOn = /^\s*(?:on\s+)?(?:a\s+)?(?:pre|post)/i.test(after) ? after : near;
    const ctx = `${before}|${afterOn}`;
    // "I raised 1m last year and now they put 3m": only the part next to the amount counts.
    const beside = `${before.split(/\b(?:and|but|now)\b/i).pop()}|${afterOn}`;
    if (NOT_DEAL.test(beside) && !PRE.test(ctx) && !POST.test(ctx) && !VAL.test(ctx)) return;
    dealMoney++;
    const pre = PRE.test(afterOn) || (PRE.test(before) && !POST.test(afterOn));
    const post = !pre && (POST.test(afterOn) || POST.test(before));
    if (pre) return set("preMoneyValuation", m.value, m.at);
    if (post) {
      hints.postMoney ??= m.value;
      hints.quote ??= quoteAt(text, m.at);
      return;
    }
    const invWord = INV.test(before) || INV.test(after.slice(0, 25)) || /%[^;\n]{0,30}\bfor\s+(?:about\s+)?$/i.test(before); // "20% for $2M"
    const valWord = VAL.test(afterOn) || VAL.test(before) || /\bcap\b/i.test(ctx);
    const atBefore = /\b(?:at|on)\s+(?:an?\s+)?$/i.test(before);
    if ((valWord && !(invWord && !VAL.test(afterOn) && !VAL.test(before))) || (atBefore && (i > 0 || asked === "preMoneyValuation")))
      return set("preMoneyValuation", m.value, m.at, 0.6, "You did not say pre-money or post-money. I read it as pre-money. Please check.");
    if (asked === "preMoneyValuation" && money.length === 1 && !invWord) return set("preMoneyValuation", m.value, m.at, 0.6, "I read this as the pre-money valuation. Please check.");
    if (invWord || asked === "investment" || money.length > 1 || asked == null) set("investment", m.value, m.at, invWord || asked === "investment" ? 0.95 : /^\s*(?:dollars\s*)?(?:at|on)\b/i.test(after) ? 0.9 : 0.65);
  });
  // A bare small number as the answer to a money question is not clear enough to use.
  if ((asked === "investment" || asked === "preMoneyValuation") && !money.length && short && !/%/.test(whole)) {
    const bare = all.find((m) => m.value > 0 && m.value < 10_000);
    if (bare) unclear = `Did you mean $${bare.value} million? Please type it like "${bare.value}m".`;
  }

  // ---- ownership: "for 20%", "20% of the company", "20% equity" ----
  const own =
    t.match(/(\d+(?:\.\d+)?)\s?%\s*(?:of\s+(?:the|my|our|your)\s+(?:company|equity|business|startup|shares)|of\s+(?:equity|shares)|equity|stake|ownership|of\s+us\b)/i) ??
    (dealMoney || asked === "investment" || asked === "preMoneyValuation" ? t.match(/\b(?:for|takes?|taking|wants?|get|own)\s+(?:an?\s+)?(\d+(?:\.\d+)?)\s?%(?!\s*(?:post[\s-]?money\s+)?(?:option|esop|employee|pool|dividend|discount|cumul))/i) : null) ??
    (asked === "preMoneyValuation" && short ? t.match(/^\D{0,20}(\d+(?:\.\d+)?)\s?%\D{0,12}$/) : null);
  if (own) {
    const p = Number(own[1]) / 100;
    if (p > 0 && p < 1) {
      hints.ownership = p;
      hints.quote ??= quoteAt(text, own.index ?? 0);
    }
  }

  // ---- option pool ----
  const poolNo = t.match(/\b(?:no|zero|without (?:an?|any))\s+(?:new\s+)?(?:option\s+pool|esop|pool)\b/i);
  const pool =
    t.match(/(\d+(?:\.\d+)?)\s?%\s*(?:post[\s-]?money\s+)?(?:unallocated\s+|employee\s+|stock\s+|new\s+)*(?:option|esop|pool)/i) ??
    t.match(/(?:option\s+pool|esop|\bpool\b)[^.;,\d\n]{0,30}(\d+(?:\.\d+)?)\s?%/i);
  if (poolNo) set("optionPoolPct", 0, poolNo.index ?? 0);
  else if (pool) set("optionPoolPct", Number(pool[1]) / 100, pool.index ?? 0);
  else if (asked === "optionPoolPct") {
    const b = whole.match(/^\D{0,20}?(\d+(?:\.\d+)?)\s?(?:%|percent)?\D{0,15}$/);
    if (/^(?:no|none|zero|nope|nothing|no pool)\b/i.test(whole)) set("optionPoolPct", 0, 0);
    else if (b && Number(b[1]) < 100 && !dealMoney && !/\d\s?(?:x|times)\b/i.test(whole)) set("optionPoolPct", Number(b[1]) / 100, 0);
  }
  if ((pool || poolNo) && !poolNo) {
    const around = t.slice(pool!.index ?? 0, (pool!.index ?? 0) + 120);
    if (/(?:in|inside|part of|from|out of|counted in|included in)\s+(?:the\s+)?pre\b/i.test(around)) set("optionPoolInPreMoney", true, pool!.index ?? 0);
    else if (/(?:after|on top of|added to|outside)\s+(?:the\s+)?(?:round|pre|post|investment)/i.test(around)) set("optionPoolInPreMoney", false, pool!.index ?? 0);
  }

  // ---- participation and its cap ----
  const capM =
    t.match(/(?:cap(?:ped)?(?:\s+(?:at|of|is))?|up to|until(?: they get)?|maximum of|max)\s*:?\s*(\d+(?:\.\d+)?)\s?(?:x|times)\b/i) ??
    t.match(/(\d+(?:\.\d+)?)\s?x\s+(?:total\s+|participation\s+)?cap\b/i) ??
    (asked === "capMultiple" && !/%/.test(whole) ? whole.match(/^\D{0,15}(\d+(?:\.\d+)?)\s*(?:x|times)?\D{0,15}$/) : null);
  const nonPart = t.match(/\b(?:non[\s-]?|not\s+|no\s+|isn'?t\s+)participat\w*/i);
  // "then share the rest", "also get a share of what is left", "double dip": participating, in plain words.
  const part = t.match(/participat\w*/i) ?? t.match(/\b(?:shares?|sharing|split|splits|take|takes|get|gets)\b[^.;\n]{0,25}\b(?:the\s+rest|the\s+remainder|what(?:'s|\s+is)\s+left|the\s+remaining)\b/i) ?? t.match(/\bdouble[\s-]?dip\w*/i);
  const noCap = t.match(/\b(?:no cap|uncapped|without (?:any |a )?cap|full(?:y)?[\s-]+participat\w*|full participation)\b/i);
  if (nonPart) set("participation", "none", nonPart.index ?? 0);
  else if (noCap && (part || asked === "participation" || asked === "capMultiple")) set("participation", "full", noCap.index ?? 0);
  else if (capM && (part || asked === "participation" || asked === "capMultiple")) {
    set("participation", "capped", capM.index ?? 0);
    set("capMultiple", Number(capM[1]), capM.index ?? 0);
  } else if (part && /\bcap(?:ped)?\b/i.test(t)) set("participation", "capped", part.index ?? 0);
  else if (part) set("participation", "full", part.index ?? 0, 0.75);
  else if (asked === "participation") {
    if (/^(?:no|none|nope|not|non)\b/i.test(whole)) set("participation", "none", 0, 0.9);
    else if (/^(?:yes|yeah|yep|full|fully)\b/i.test(whole)) set("participation", "full", 0, 0.75);
    else if (/\bcap/i.test(whole)) set("participation", "capped", 0);
  }

  // ---- liquidation preference ----
  if (/\bno\s+(?:liquidation\s+)?preference\b/i.test(t)) set("liquidationPrefMultiple", 0, t.search(/\bno\s+(?:liquidation\s+)?preference\b/i));
  else {
    for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s?(?:x\b|times\b)/gi)) {
      const i = m.index;
      const b = t.slice(Math.max(0, i - 25), i);
      const a = t.slice(i + m[0].length, i + m[0].length + 28);
      if (/cap(?:ped)?(?:\s+(?:at|of|is))?\s*:?\s*$|up to\s*$|until(?: they get)?\s*$|max(?:imum of)?\s*$/i.test(b) || /^\s*(?:total\s+|participation\s+)?cap\b/i.test(a)) continue;
      if (/^\s*(?:revenue|arr|return|growth|ebitda|sales|bigger|larger|more)/i.test(a) || asked === "capMultiple") continue;
      const v = Number(m[1]);
      if (v > 10) continue;
      set("liquidationPrefMultiple", v, i);
      break;
    }
    // "double their money back", "twice what they put in"
    const word = t.match(/\b(double|twice|two times|triple|three times|one time|once)\b[^.;,\n]{0,25}\b(?:money|investment|back|put in|invested|amount)\b/i) ?? t.match(/\b(?:get|gets|take|takes|want|wants)\s+(?:just\s+)?(their|its)\s+(?:money|investment)\s+back\b/i);
    if (word && !("liquidationPrefMultiple" in f)) {
      const w = word[1].toLowerCase();
      const v = /double|twice|two/.test(w) ? 2 : /triple|three/.test(w) ? 3 : 1;
      set("liquidationPrefMultiple", v, word.index ?? 0, 0.8);
    }
    if (asked === "liquidationPrefMultiple" && !("liquidationPrefMultiple" in f) && !dealMoney && !/%|\bpool\b/i.test(whole)) {
      const m = whole.match(/^\D{0,15}?(\d+(?:\.\d+)?|one|two|three)\b\D{0,15}$/i);
      if (m && num(m[1]) <= 5) set("liquidationPrefMultiple", num(m[1]), 0);
      else if (/^(?:standard|normal|usual)\b/i.test(whole)) set("liquidationPrefMultiple", 1, 0, 0.6, "You said it is standard. 1x is the usual value. Please check.");
      else if (/^(?:no|none|zero)\b/i.test(whole)) set("liquidationPrefMultiple", 0, 0, 0.6, "I read this as no preference. Please check.");
    }
  }

  // ---- anti-dilution, board, vetoes, dividend, investor ----
  const ratchet = t.match(/full[\s-]?ratchet/i);
  const narrow = t.match(/narrow[\s-]?based/i);
  const broad = t.match(/broad[\s-]?based|weighted[\s-]?average/i);
  const noAnti = t.match(/\b(?:no|without)\s+anti[\s-]?dilution/i);
  if (noAnti) set("antiDilution", "none", noAnti.index ?? 0);
  else if (ratchet && !/\b(?:no|not|without)\s+(?:a\s+)?full[\s-]?ratchet/i.test(t)) set("antiDilution", "full-ratchet", ratchet.index ?? 0);
  else if (narrow) set("antiDilution", "narrow", narrow.index ?? 0);
  else if (broad) set("antiDilution", "broad", broad.index ?? 0);

  if (/\bboard\b|\bseats?\b|directors?\b/i.test(t)) {
    const slash = t.match(/\b(\d)\s*[/-]\s*(\d)\s*[/-]\s*(\d)\b/);
    const N = "(\\d|no|one|two|three|four|five|a)";
    const of = (who: string) => t.match(new RegExp(`\\b${N}\\s+(?:board\\s+)?(?:seats?\\s+|directors?\\s+)?(?:(?:for|to|by|from)\\s+)?(?:the\\s+)?(?:${who})`, "i")) ?? null;
    const rev = (who: string) => t.match(new RegExp(`(?:${who})\\s+(?:gets?|has|have|takes?|holds?|keeps?|wants?)\\s+${N}\\b`, "i"));
    const fo = of("founders?|us\\b|me\\b") ?? rev("founders?|\\bwe|\\bI");
    const iv = of("investors?|them\\b|vcs?\\b") ?? rev("investors?|they|vcs?");
    const ind = of("independents?|neutral|outside") ?? rev("independents?");
    if (slash) set("boardSeats", { founders: +slash[1], investors: +slash[2], independent: +slash[3] }, slash.index ?? 0);
    else if (fo && iv) set("boardSeats", { founders: num(fo[1]), investors: num(iv[1]), independent: ind ? num(ind[1]) : 0 }, fo.index ?? 0);
  }
  const veto = t.match(/\bveto(?:es)?(?:\s+rights?)?\s+(?:over|on|for)\s+([^.;\n]{3,160})/i);
  if (/\bno\s+vetoe?s?\b|\bno\s+veto\b/i.test(t)) set("vetoRights", [], t.search(/\bno\s+veto/i));
  else if (veto) set("vetoRights", veto[1].split(/,|\band\b/i).map((s) => s.trim()).filter(Boolean).slice(0, 10), veto.index ?? 0);
  const div = t.match(/(\d+(?:\.\d+)?)\s?%\s*(?:cumulative\s+|annual\s+|yearly\s+)*dividends?/i) ?? t.match(/dividends?\s*(?:of|at|:|is)?\s*(\d+(?:\.\d+)?)\s?%/i);
  if (/\bno\s+dividends?\b/i.test(t)) set("dividendPct", 0, t.search(/\bno\s+dividend/i));
  else if (div) set("dividendPct", Number(div[1]), div.index ?? 0);
  const who =
    t.match(/\b(?:investor|fund|vc|firm)(?:'s name)?\s*(?:is|:|called|named)\s*([A-Z][\w&.'-]*(?:\s+[A-Z][\w&.'-]*){0,4})/) ??
    t.match(/\b([A-Z][\w&']*(?:\s+[A-Z][\w&']*){0,3}\s+(?:Capital|Ventures?|Partners|Fund|VC|Angels|Group|Investments?))\b/);
  if (who) set("investorName", who[1].replace(/^(?:The|From|And|Hi|So)\s+/, "").replace(/[.,]+$/, ""), who.index ?? 0);

  return { fields: f, hints, ...(unclear ? { unclear } : {}) };
}

// ---------- conversation state ----------

const val = (g: GatherState, k: FieldKey) => g.fields[k]?.value ?? null;
const settled = (g: GatherState, k: FieldKey) => val(g, k) !== null || g.skipped.includes(k);

/** Adds new details. A later message corrects an earlier one. Valuation is worked out here in code when the founder gave post-money or a share. */
export function mergeDetails(g: GatherState, p: Pick<Parsed, "fields" | "hints">): GatherState {
  const fields = { ...g.fields, ...p.fields } as GatherState["fields"];
  const hints = { ...g.hints, ...p.hints };
  const had = p.fields.preMoneyValuation?.value;
  if (had !== undefined && had !== null) {
    delete hints.postMoney;
    delete hints.ownership;
  } else if (p.hints.ownership) delete hints.postMoney;
  else if (p.hints.postMoney) delete hints.ownership;
  const inv = fields.investment?.value;
  if (typeof inv === "number" && inv > 0 && (hints.postMoney || hints.ownership)) {
    const post = hints.postMoney ?? inv / hints.ownership!;
    const pre = Math.round(post - inv);
    const money = (n: number) => formatField("money", n);
    const how = hints.postMoney
      ? `Worked out from post-money: ${money(post)} - ${money(inv)} = ${money(pre)}.`
      : `Worked out from the share: ${money(inv)} / ${+(hints.ownership! * 100).toFixed(2)}% = ${money(post)} post-money, minus ${money(inv)} = ${money(pre)}.`;
    if (pre > 0) fields.preMoneyValuation = { value: pre, quote: hints.quote ?? null, confidence: 0.9, note: how };
  }
  // A cap only makes sense with capped participation.
  if (fields.participation?.value !== "capped" && p.fields.participation) delete fields.capMultiple;
  const skipped = g.skipped.filter((k) => (fields[k]?.value ?? null) === null);
  return { ...g, fields, hints, skipped };
}

export function skipAsked(g: GatherState): GatherState {
  return g.asked && !REQUIRED.includes(g.asked) && !g.skipped.includes(g.asked) ? { ...g, skipped: [...g.skipped, g.asked] } : g;
}

export function missing(g: GatherState): AskKey[] {
  return ASK_ORDER.filter((k) => {
    if (settled(g, k)) return false;
    if (k === "capMultiple") return val(g, "participation") === "capped";
    if (k === "preMoneyValuation") return !(g.hints.postMoney || g.hints.ownership) || val(g, "investment") !== null;
    return true;
  });
}

export const hasRequired = (g: GatherState) => REQUIRED.every((k) => val(g, k) !== null);
export const isReady = (g: GatherState) => missing(g).length === 0 && hasRequired(g);
export const hasStarted = (g: GatherState | undefined): g is GatherState => !!g && (Object.keys(g.fields).length > 0 || !!g.asked);

const META = new Map(FIELD_META.map((m) => [m.key, m]));
function show(k: FieldKey, v: unknown): string {
  const m = META.get(k)!;
  if (k === "liquidationPrefMultiple" || k === "capMultiple") return `${v}x`;
  if (k === "participation") return v === "none" ? "non-participating" : v === "full" ? "fully participating" : "participating with a cap";
  if (k === "optionPoolPct" && v === 0) return "no new pool";
  if (k === "dividendPct") return `${v}% per year`;
  if (k === "vetoRights" && Array.isArray(v) && !v.length) return "none";
  return formatField(m.kind, v);
}
const label = (k: FieldKey) => META.get(k)!.label.replace(/ \(.*\)$/, "");
const join = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export type Reply = { text: string; more?: string; replies?: string[]; asked?: AskKey };

/** The assistant's next line: what it noted, what is still missing by name, and one question. Written by code, not by the AI. */
export function nextReply(g: GatherState, changed: FieldKey[], opts: { skipped?: boolean; resume?: boolean; unclear?: string; blocked?: boolean; start?: boolean } = {}): Reply {
  const left = missing(g);
  const next = left[0];
  const lines: string[] = [];
  if (opts.start) lines.push("Sure, no document needed. Tell me what you know, in your own words, and I will ask for the rest.");
  if (changed.length) lines.push(`Noted:\n\n${changed.map((k) => `- ${label(k)}: **${show(k, val(g, k))}**`).join("\n")}`);
  const derived = changed.includes("preMoneyValuation") ? g.fields.preMoneyValuation?.note : undefined;
  if (derived?.startsWith("Worked out")) lines.push(derived);
  if (g.hints.postMoney && val(g, "investment") === null) lines.push("I have the post-money valuation. I need the investment to work out the pre-money.");
  if (g.hints.ownership && val(g, "investment") === null) lines.push(`I have their share (${+(g.hints.ownership * 100).toFixed(2)}%). I need the investment to work out the valuation.`);
  if (opts.skipped && g.asked && g.skipped.includes(g.asked)) lines.push(`No problem, we can leave ${PLAIN[g.asked] ?? label(g.asked)} open. ${FALLBACK[g.asked] ?? ""}`.trim());
  if (opts.blocked) lines.push(`I cannot work out your payout without ${join(left.filter((k) => REQUIRED.includes(k)).map((k) => PLAIN[k]!))}.`);
  if (!next) return { text: lines.join("\n\n") };
  if (opts.unclear) lines.push(opts.unclear);
  else {
    if (left.length > 1 && !opts.blocked) lines.push(`${opts.resume ? "Back to your offer. " : ""}Still missing: ${join(left.map((k) => PLAIN[k]!))}.`);
    else if (opts.resume) lines.push("Back to your offer.");
    lines.push(QUESTION[next].text);
  }
  const replies = [...QUESTION[next].replies.filter((r) => !(REQUIRED.includes(next) && r === "I don't know")), ...(hasRequired(g) ? ["Skip the rest"] : [])];
  return { text: lines.join("\n\n"), replies, asked: next };
}

// ---------- what does this message want? ----------

export const isSkip = (t: string) => !isFinish(t) && /^\s*(?:i\s+(?:do\s*n[o']?t|dont)\s+know|idk|dunno|not\s+sure|no\s+idea|unsure|skip(?:\s+(?:it|this|that))?|pass|unknown|not\s+(?:stated|mentioned|given)|they\s+(?:didn'?t|did\s+not)\s+say)\b.{0,25}$/i.test(t);
export const isFinish = (t: string) =>
  /^\s*(?:skip\s+(?:the\s+)?(?:rest|all)|that'?s\s+(?:all|it|everything)|nothing\s+else|done|no\s+more|calculate|go\s+ahead|continue|(?:just\s+)?(?:show|give|make|draw)\s+(?:me\s+)?(?:the\s+|my\s+|a\s+)?(?:results?|charts?|graphs?|numbers|payouts?))\b.{0,20}$/i.test(t);
export const isApprove = (t: string) => /^\s*(?:yes,?\s+|ok(?:ay)?,?\s+|looks?\s+(?:good|right|correct),?\s+)?(?:i\s+)?(?:approve|approved|confirm|confirmed)(?:\s+(?:it|them|this|all|the\s+terms|terms|these|the\s+asks|priorities))?\s*[.!]?\s*$/i.test(t);
/** "What is a 2x preference?" is a lesson, not a detail of the offer. */
export const isLesson = (t: string) => /^\s*(?:what(?:'s|\s+is|\s+are|\s+does|\s+if|\s+would)?|why|how|explain|define|tell\s+me\s+(?:about|what|how)|difference|meaning|when|which|who|where)\b/i.test(t);
export const isQuestion = (t: string) => /\?\s*$/.test(t) || isLesson(t) || /^\s*(?:is|are|can|could|should|do|does|did|would|will)\b/i.test(t);
/** "I got an offer", "I don't have a document": start collecting. */
export const wantsToStart = (t: string) =>
  t.length < 400 && !/\?\s*$/.test(t) &&
  (/\b(?:don'?t|do not|no|without)\s+(?:have\s+)?(?:an?\s+|the\s+|any\s+)?(?:file|document|pdf|term\s?sheet|paper)/i.test(t) ||
    /\b(?:got|have|received|get|getting|with|about|check|analy[sz]e|review|compare|understand)\b.{0,40}\b(?:offer|term\s?sheet|deal)\b/i.test(t) ||
    /\b(?:investor|vc|fund)\b.{0,30}\b(?:offered|offering|wants?\s+to\s+invest|made)\b/i.test(t) ||
    /\b(?:type|enter|give|tell)\b.{0,20}\b(?:details|terms|numbers)\b/i.test(t));
/** A long or many-line text is a document: the AI reads it as a whole. */
export const isDocument = (t: string) => t.trim().split(/\s+/).length >= 90 || t.split(/\r?\n/).filter((l) => l.trim()).length >= 7;
const TOPICS: [FieldKey, RegExp][] = [
  ["liquidationPrefMultiple", /back|first|twice|double|triple|prefer/i],
  ["participation", /\brest\b|\bleft\b|particip/i],
  ["boardSeats", /board|\bseats?\b|control/i],
  ["vetoRights", /veto|approv/i],
  ["dividendPct", /dividend/i],
  ["antiDilution", /dilut|ratchet/i],
  ["optionPoolPct", /pool|esop/i],
  ["expiryDate", /expir|until|valid|deadline/i],
];
/** Worth a second reading by the AI: a full sentence where the code reader may have missed something. */
export const worthAiReading = (t: string, p: Parsed) => {
  const words = t.trim().split(/\s+/).length;
  // Every topic in the message is already understood: no need to wait for the AI.
  const known = Object.keys(p.fields).length + (p.hints.ownership || p.hints.postMoney ? 1 : 0);
  if (known >= 2 && TOPICS.every(([k, r]) => k in p.fields || !r.test(t))) return false;
  return words >= 4 && t.length <= 4000 && !p.unclear && (words >= 9 || Object.keys(p.fields).length === 0);
};

const ALL_KEYS = FIELD_META.map((m) => m.key);
/** Fills gaps from an AI reading. The code reader wins; where the two disagree the value is marked for checking. */
export function addAiReading(p: Parsed, ai: ExtractionResult["fields"]): Parsed {
  const fields: Details = { ...p.fields };
  for (const k of ALL_KEYS) {
    const a = ai[k] as Found;
    if (a.value === null || !a.quote) continue; // no words behind it: not stated
    if (k === "preMoneyValuation" && (p.hints.postMoney || p.hints.ownership)) continue;
    const mine = fields[k];
    if (!mine) fields[k] = { value: a.value, quote: a.quote, confidence: a.confidence, ...(a.note ? { note: a.note } : {}) };
    else if (["investment", "preMoneyValuation", "liquidationPrefMultiple", "participation"].includes(k) && JSON.stringify(mine.value) !== JSON.stringify(a.value))
      fields[k] = { ...mine, confidence: Math.min(mine.confidence, 0.5), note: mine.note ?? "I was not fully sure how to read this. Please check." };
  }
  return { ...p, fields };
}

/** The collected details in the same shape the document reader returns, so Checkpoint 1 works the same way. */
export function toExtraction(g: GatherState): ExtractionResult {
  const fields = Object.fromEntries(
    ALL_KEYS.map((k) => {
      const f = g.fields[k];
      const fallback = g.skipped.includes(k) ? `You said you don't know this. ${FALLBACK[k] ?? ""}`.trim() : undefined;
      return [k, f && f.value !== null ? f : { value: null, quote: null, confidence: 0, ...(fallback ? { note: fallback } : {}) }];
    }),
  ) as unknown as ExtractionResult["fields"];
  return { fields, source: "live", model: "typed-by-founder" };
}

export const describeValue = show;
export const fieldLabel = label;
