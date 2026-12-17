/**
 * Adapter point: where the negotiate page gets its data.
 * Today: fixtures. At merge: implement NegotiationSource from the confirmed terms (chat session),
 * lib/payout sensitivity + walk-away (math session) and the stored checkpoints (chat/auth-db sessions).
 */
import type { Checkpoint, Lever } from "@/lib/types";
import type { SavedOffer } from "./fixtures";
import { fixtureLevers, fixtureLog, fixtureWalkAway, offerA } from "./fixtures";

export type NegotiationData = {
  offer: SavedOffer;
  sensitivity: Lever[];
  walkAway: Lever[];
  exits: number[]; // exits that appear as keys in founderGainAtExit
  decisionLog: Checkpoint[];
};

export interface NegotiationSource {
  load(): Promise<NegotiationData>;
}

export const fixtureNegotiationSource: NegotiationSource = {
  async load() {
    return { offer: offerA, sensitivity: fixtureLevers, walkAway: fixtureWalkAway, exits: [20e6, 50e6, 100e6], decisionLog: fixtureLog };
  },
};
