/**
 * Where the negotiate page gets its data: the founder's most recent offer with a payout,
 * sensitivity from lib/payout, and the decision log saved by the chat.
 */
import type { Checkpoint, Lever } from "@/lib/types";
import { offerLabel } from "@/lib/flow/fields";
import { getOfferStore } from "@/lib/offer-store";
import { sensitivity, walkAway as solveWalkAway } from "@/lib/payout/solver";
import type { SavedOffer } from "./fixtures";

export type NegotiationData = {
  offer: SavedOffer;
  sensitivity: Lever[];
  walkAway: Lever[];
  exits: number[];
  decisionLog: Checkpoint[];
};

export interface NegotiationSource {
  load(): Promise<NegotiationData | null>;
}

export const chatNegotiationSource: NegotiationSource = {
  async load() {
    const s = (await getOfferStore().list()).find((o) => o.terms && o.payout && o.payout.rows.length > 0);
    if (!s?.terms || !s.payout) return null;
    const exits = s.payout.rows.map((r) => r.exit);
    const mid = exits[Math.floor(exits.length / 2)];
    const base = s.payout.rows.find((r) => r.exit === mid)?.founderPayout ?? 0;
    const w = solveWalkAway(s.terms, { exit: mid, founderPayout: base * 1.15 }, exits);
    return {
      offer: { id: s.id, name: offerLabel(s.terms), savedAt: s.updatedAt.slice(0, 10), terms: s.terms, result: s.payout },
      sensitivity: sensitivity(s.terms, exits),
      walkAway: w.levers,
      exits,
      decisionLog: [s.checkpoints.terms, s.checkpoints.priorities],
    };
  },
};
