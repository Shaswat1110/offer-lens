// Shared contract. Every session builds against these shapes. Do not change without asking the lead session.
import { z } from "zod";

export const Participation = z.enum(["none", "full", "capped"]);
export const AntiDilution = z.enum(["none", "broad", "narrow", "full-ratchet"]);

/** A term the AI extracted: value plus the exact quote it came from. */
export const ExtractedField = <T extends z.ZodTypeAny>(value: T) =>
  z.object({
    value: value.nullable(), // null = not found in the document
    quote: z.string().nullable(), // exact sentence from the document, or null
    confidence: z.number().min(0).max(1), // below 0.7 is highlighted at Checkpoint 1
    note: z.string().optional(), // why the model is unsure
  });

/** Terms after the founder confirms them at Checkpoint 1. Money in USD. */
export const Terms = z.object({
  investorName: z.string().default("Investor"),
  investment: z.number().positive(),
  preMoneyValuation: z.number().positive(),
  optionPoolPct: z.number().min(0).max(1).default(0), // fraction of post-money
  optionPoolInPreMoney: z.boolean().default(true),
  liquidationPrefMultiple: z.number().min(0).default(1),
  participation: Participation.default("none"),
  capMultiple: z.number().positive().optional(), // only when participation = "capped"
  antiDilution: AntiDilution.default("broad"),
  boardSeats: z.object({ founders: z.number(), investors: z.number(), independent: z.number() }).optional(),
  vetoRights: z.array(z.string()).default([]),
  dividendPct: z.number().min(0).default(0),
  expiryDate: z.string().nullable().default(null), // ISO date
});
export type Terms = z.infer<typeof Terms>;

/** What extraction returns before the founder confirms. */
export const ExtractionResult = z.object({
  fields: z.object({
    investorName: ExtractedField(z.string()),
    investment: ExtractedField(z.number()),
    preMoneyValuation: ExtractedField(z.number()),
    optionPoolPct: ExtractedField(z.number()),
    optionPoolInPreMoney: ExtractedField(z.boolean()),
    liquidationPrefMultiple: ExtractedField(z.number()),
    participation: ExtractedField(Participation),
    capMultiple: ExtractedField(z.number()),
    antiDilution: ExtractedField(AntiDilution),
    boardSeats: ExtractedField(z.object({ founders: z.number(), investors: z.number(), independent: z.number() })),
    vetoRights: ExtractedField(z.array(z.string())),
    dividendPct: ExtractedField(z.number()),
    expiryDate: ExtractedField(z.string()),
  }),
  source: z.enum(["live", "saved"]), // "saved" = cached result, shown to the user
  model: z.string(),
});
export type ExtractionResult = z.infer<typeof ExtractionResult>;

export type PayoutRow = {
  exit: number;
  investorPayout: number;
  founderPayout: number;
  founderPct: number;
  formula: string; // plain text, shown in "Show formula"
};

export type PayoutResult = {
  postMoney: number;
  investorOwnership: number;
  rows: PayoutRow[];
  assumptions: string[];
};

export type Compare = { crossoverExit: number | null; note: string };

export type Lever = {
  term: string;
  change: string; // "2x participating -> 1x non-participating"
  founderGainAtExit: Record<number, number>;
  verdict: "must-have" | "nice-to-have" | "can-give-up";
};

/** Checkpoint state is stored so a page refresh keeps the pause. */
export type Checkpoint = {
  id: "terms" | "priorities";
  status: "waiting" | "approved";
  edits: { field: string; from: unknown; to: unknown; at: string }[]; // the decision log
};
