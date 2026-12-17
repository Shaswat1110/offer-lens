/**
 * ADAPTERS: the only file that knows which module does which step.
 * At merge, swap each mock for the real import. Signatures must stay the same.
 *
 *   extract     <- ai-extract session  (text -> ExtractionResult; throws Error with a user-safe message)
 *   readPdf     <- ai-extract session  (browser PDF text reader)
 *   computePayout <- math session      (Terms -> PayoutResult)
 *   compare     <- charts/math session (saved offers -> Compare)
 *   suggestLevers <- charts session    (Terms + PayoutResult -> Lever[])
 */
import type { Compare, ExtractionResult, Lever, PayoutResult, Terms } from "@/lib/types";
import { mockCompare, mockExtract, mockLevers, mockPayout, mockReadPdf } from "./mocks";

export type Adapters = {
  extract(text: string): Promise<ExtractionResult>;
  readPdf(file: File): Promise<string>;
  computePayout(terms: Terms): Promise<PayoutResult>;
  compare(terms: Terms, payout: PayoutResult): Promise<Compare>;
  suggestLevers(terms: Terms, payout: PayoutResult): Promise<Lever[]>;
};

export const adapters: Adapters = {
  extract: mockExtract,
  readPdf: mockReadPdf,
  computePayout: async (t) => mockPayout(t),
  compare: () => mockCompare(),
  suggestLevers: mockLevers,
};
