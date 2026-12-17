import type { Adapters } from "./adapters";
import type { FlowEvent } from "./machine";
import type { FlowState } from "./types";

/**
 * Fixed driver. Given the state, it runs the one automatic step for that state and returns the event.
 * Returns null when the chat must wait (input, both checkpoints) or the flow is finished.
 * The step order lives in the reducer and here, never in AI output.
 */
export async function runStep(s: FlowState, a: Adapters, now: () => string = () => new Date().toISOString()): Promise<FlowEvent | null> {
  try {
    switch (s.step) {
      case "extracting":
        try {
          return { type: "EXTRACTED", result: await a.extract(s.rawText), at: now() };
        } catch (err) {
          return { type: "EXTRACT_FAILED", message: err instanceof Error ? err.message : "Something went wrong.", at: now() };
        }
      case "payout":
        return s.terms ? { type: "PAYOUT_DONE", payout: await a.computePayout(s.terms), at: now() } : null;
      case "compare":
        return s.terms && s.payout ? { type: "COMPARE_DONE", compare: await a.compare(s.terms, s.payout), at: now() } : null;
      case "negotiation":
        return s.terms && s.payout ? { type: "NEGOTIATION_DONE", levers: await a.suggestLevers(s.terms, s.payout), at: now() } : null;
      case "exports":
        return s.done ? null : { type: "EXPORTS_DONE", at: now() };
      default:
        return null; // input, checkpoint1, checkpoint2: wait for the founder
    }
  } catch {
    return null;
  }
}
