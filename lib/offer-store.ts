// The one place that decides where offers are kept: this browser (guests) or the account (signed in).
// Pages import getOfferStore from here, so the choice is made before any page can ask for an offer.
import type { FlowState } from "@/lib/flow/types";
import { localOfferStore, type OfferStore } from "@/lib/storage";
import { createSupabaseOfferStore } from "@/lib/storage-supabase";
import { getBrowserSupabase } from "@/lib/supabase/client";

/** The sign-in cookie is there before the sign-in check ends, so the right store is known at once, even on a slow connection. */
export const hasSessionCookie = (cookie: string) => /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.0)?=/.test(cookie);

let cloud: OfferStore | null = null;
let signedIn: boolean | null = null; // null: the sign-in check has not ended, so the cookie decides

function accountStore(): OfferStore | null {
  if (typeof window === "undefined") return null;
  if (!(signedIn ?? hasSessionCookie(document.cookie))) return null;
  const sb = getBrowserSupabase();
  if (!sb) return null;
  return (cloud ??= createSupabaseOfferStore(sb));
}

/** Called when the sign-in check ends, and on every sign-in or sign-out. */
export function setSignedIn(value: boolean): void {
  signedIn = value;
  if (!value) cloud = null;
}

/** Runs on the account. If the cloud has a problem, the chat keeps working from this browser. */
async function run<T>(job: (s: OfferStore) => Promise<T>): Promise<T> {
  const account = accountStore();
  if (!account) return job(localOfferStore);
  try {
    return await job(account);
  } catch {
    return job(localOfferStore);
  }
}

const store: OfferStore = {
  list: () => run((s) => s.list()),
  save: (state) => run((s) => s.save(state)),
  async get(id) {
    const account = accountStore();
    if (!account) return localOfferStore.get(id);
    let hit: FlowState | null = null;
    let failed: unknown = null;
    try {
      hit = await account.get(id);
    } catch (e) {
      failed = e;
    }
    // A save that could not reach the cloud is kept in this browser, so take the newer copy.
    const mine = await localOfferStore.get(id);
    if (hit && mine) return mine.updatedAt > hit.updatedAt ? mine : hit;
    if (hit ?? mine) return hit ?? mine;
    if (failed) throw failed; // not the same as "no such offer": the page retries
    return null;
  },
  async remove(id) {
    await run((s) => s.remove(id));
    await localOfferStore.remove(id); // also the copy in this browser, or it would come back
  },
};

export const getOfferStore = (): OfferStore => store;
