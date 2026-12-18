import { AntiDilution, Participation } from "@/lib/types";
import type { FieldKey } from "./types";

export type FieldKind = "money" | "pct" | "number" | "text" | "bool" | "enum" | "list" | "board" | "date";

export type FieldMeta = { key: FieldKey; label: string; kind: FieldKind; options?: readonly string[]; required?: boolean };

export const FIELD_META: FieldMeta[] = [
  { key: "investorName", label: "Investor", kind: "text" },
  { key: "investment", label: "Investment", kind: "money", required: true },
  { key: "preMoneyValuation", label: "Pre-money valuation", kind: "money", required: true },
  { key: "optionPoolPct", label: "Option pool (of post-money)", kind: "pct" },
  { key: "optionPoolInPreMoney", label: "Option pool counted in pre-money", kind: "bool" },
  { key: "liquidationPrefMultiple", label: "Liquidation preference (x)", kind: "number" },
  { key: "participation", label: "Participation", kind: "enum", options: Participation.options },
  { key: "capMultiple", label: "Participation cap (x)", kind: "number" },
  { key: "antiDilution", label: "Anti-dilution", kind: "enum", options: AntiDilution.options },
  { key: "boardSeats", label: "Board seats (founders / investors / independent)", kind: "board" },
  { key: "vetoRights", label: "Investor veto rights", kind: "list" },
  { key: "dividendPct", label: "Dividend (% per year)", kind: "number" },
  { key: "expiryDate", label: "Offer expires", kind: "date" },
];

export const FIELD_LABEL: Record<string, string> = Object.fromEntries(FIELD_META.map((f) => [f.key, f.label]));

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function formatMoney(n: number): string {
  return usd.format(n);
}

const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 });

/** "Kestrel Ventures, $2M at $10M". Short enough for a menu, and different for each offer. */
export function offerLabel(t: { investorName: string; investment: number; preMoneyValuation: number }): string {
  const deal = `${compact.format(t.investment)} at ${compact.format(t.preMoneyValuation)}`;
  return t.investorName === "Investor" ? `Offer: ${deal}` : `${t.investorName}, ${deal}`;
}

/** What the math uses when a term was never stated. */
const ASSUMED: Partial<Record<FieldKey, string>> = { liquidationPrefMultiple: "1x", participation: "non-participating", optionPoolPct: "no new pool" };

/** A term for the brief. A default is never shown as if the founder had approved it. */
export function termForBrief(m: FieldMeta, terms: Record<string, unknown> | null | undefined, draft: Partial<Record<FieldKey, unknown>>): string {
  if ((draft[m.key] ?? null) === null) return `not stated${ASSUMED[m.key] ? ` (the math uses ${ASSUMED[m.key]})` : ""}`;
  return formatField(m.kind, terms ? terms[m.key] : draft[m.key]) || "none";
}

export function formatField(kind: FieldKind, value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  switch (kind) {
    case "money":
      return typeof value === "number" ? formatMoney(value) : String(value);
    case "pct":
      return typeof value === "number" ? `${+(value * 100).toFixed(2)}%` : String(value);
    case "bool":
      return value ? "Yes" : "No";
    case "list":
      return Array.isArray(value) ? value.join("; ") : String(value);
    case "board": {
      const b = value as { founders: number; investors: number; independent: number };
      return `${b.founders} / ${b.investors} / ${b.independent}`;
    }
    default:
      return String(value);
  }
}

export type ParseResult = { ok: true; value: unknown } | { ok: false; message: string };

function toNumber(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase().replace(/[$,\s]/g, "");
  if (cleaned === "") return null;
  const m = cleaned.match(/^(-?\d*\.?\d+)([kmb])?$/);
  if (!m) return null;
  const mult = m[2] === "k" ? 1e3 : m[2] === "m" ? 1e6 : m[2] === "b" ? 1e9 : 1;
  return parseFloat(m[1]) * mult;
}

/** Turn what the founder typed into a typed value. Empty text means "not set" (null). */
export function parseFieldInput(meta: FieldMeta, raw: string): ParseResult {
  const text = raw.trim();
  if (text === "") return { ok: true, value: null };
  switch (meta.kind) {
    case "money":
    case "number": {
      const n = toNumber(text);
      if (n === null || n < 0) return { ok: false, message: "Enter a number, for example 2000000 or 2m." };
      return { ok: true, value: n };
    }
    case "pct": {
      const hasPct = text.includes("%");
      const n = toNumber(text.replace("%", ""));
      if (n === null || n < 0) return { ok: false, message: "Enter a percentage, for example 10%." };
      // "10" and "10%" both mean 10%. "0.1" means 10% (a fraction).
      const frac = hasPct || n > 1 ? n / 100 : n;
      return { ok: true, value: frac };
    }
    case "bool": {
      const t = text.toLowerCase();
      if (["yes", "true", "y"].includes(t)) return { ok: true, value: true };
      if (["no", "false", "n"].includes(t)) return { ok: true, value: false };
      return { ok: false, message: "Choose Yes or No." };
    }
    case "enum":
      return meta.options?.includes(text) ? { ok: true, value: text } : { ok: false, message: `Choose one of: ${meta.options?.join(", ")}.` };
    case "list":
      return { ok: true, value: text.split(/[;\n]/).map((s) => s.trim()).filter(Boolean) };
    case "board": {
      const parts = text.split(/[\/,\s]+/).filter(Boolean).map(Number);
      if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p) || p < 0)) {
        return { ok: false, message: "Enter three numbers, for example 2 / 2 / 1." };
      }
      return { ok: true, value: { founders: parts[0], investors: parts[1], independent: parts[2] } };
    }
    case "date": {
      return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text))
        ? { ok: true, value: text }
        : { ok: false, message: "Use the format YYYY-MM-DD." };
    }
    default:
      return { ok: true, value: text };
  }
}
