"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { FlowState } from "@/lib/flow/types";
import { localOfferStore, OFFERS_CHANGED, setOfferStore, type OfferStore } from "@/lib/storage";
import { createSupabaseOfferStore, importLocalOffers } from "@/lib/storage-supabase";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";

// Chooses where offers are stored: this browser (guests) or the account (signed in).
// Guest mode never loads Supabase: when it is not configured this file changes nothing.

const WAIT_MS = 4000; // never block the chat longer than this if sign-in check is slow
/** Offers the founder chose not to add. Only those are never offered again. */
const declinedKey = (userId: string) => `offerlens.declined.${userId}`;
function declined(userId: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(declinedKey(userId)) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

let active: OfferStore = localOfferStore;
let release: () => void = () => {};

if (typeof window !== "undefined" && getBrowserSupabase()) {
  // Pages may ask for offers before the sign-in check ends. Hold those calls until it ends.
  const ready = new Promise<void>((resolve) => {
    release = resolve;
    setTimeout(resolve, WAIT_MS);
  });
  const run = async <T,>(cloud: (s: OfferStore) => Promise<T>): Promise<T> => {
    await ready;
    const store = active;
    if (store === localOfferStore) return cloud(localOfferStore);
    try {
      return await cloud(store);
    } catch {
      return cloud(localOfferStore); // cloud problem: the chat keeps working from this browser
    }
  };
  setOfferStore({
    list: () => run((s) => s.list()),
    get: async (id) => {
      const hit = await run((s) => s.get(id));
      if (active === localOfferStore) return hit;
      // A save that could not reach the cloud is kept in this browser, so take the newer copy.
      const mine = await localOfferStore.get(id);
      return hit && mine ? (mine.updatedAt > hit.updatedAt ? mine : hit) : (hit ?? mine);
    },
    save: (state) => run((s) => s.save(state)),
    remove: async (id) => {
      await run((s) => s.remove(id));
      await localOfferStore.remove(id); // also the copy in this browser, or it would come back
    },
  });
}

export function StorageBridge() {
  const { configured, loading, user } = useAuth();
  const [pending, setPending] = useState<FlowState[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const path = usePathname();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!configured || loading) return;
    const sb = getBrowserSupabase();
    active = userId && sb ? createSupabaseOfferStore(sb) : localOfferStore;
    release();
    let live = true;
    if (userId && sb) {
      const no = declined(userId);
      void Promise.all([localOfferStore.list(), active.list()])
        .then(([mine, cloud]) => {
          const there = new Set(cloud.map((o) => o.id));
          if (live) setPending(mine.filter((o) => !there.has(o.id) && !no.has(o.id) && o.messages.length > 0));
        })
        .catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [configured, loading, userId]);

  // In a chat the box would cover the input, so it waits for the next page.
  if (!userId || pending.length === 0 || path?.startsWith("/chat/")) return msg ? <Note text={msg} onClose={() => setMsg(null)} /> : null;

  const decline = () => {
    localStorage.setItem(declinedKey(userId), JSON.stringify([...declined(userId), ...pending.map((o) => o.id)]));
    setPending([]);
  };

  return (
    <aside
      role="region"
      aria-label="Import saved offers"
      className="fixed bottom-4 left-4 z-50 max-w-xs space-y-2 rounded-lg border border-line bg-surface p-4 text-sm text-ink-2 shadow-lg"
    >
      <p>
        You have {pending.length} offer{pending.length === 1 ? "" : "s"} saved in this browser. Add {pending.length === 1 ? "it" : "them"} to your account?
      </p>
      <div className="flex gap-4">
        <button
          type="button"
          className="font-medium text-accent-ink underline underline-offset-4"
          onClick={async () => {
            const sb = getBrowserSupabase();
            if (!sb || busy) return;
            setBusy(true);
            try {
              const n = await importLocalOffers(createSupabaseOfferStore(sb), pending);
              setPending([]);
              window.dispatchEvent(new Event(OFFERS_CHANGED));
              setMsg(`Added ${n} offer${n === 1 ? "" : "s"} to your account.`);
            } catch {
              setMsg("Could not import right now. Your offers are still in this browser.");
              setPending([]);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Adding..." : "Add to my account"}
        </button>
        <button type="button" className="text-ink-3 underline underline-offset-4" onClick={decline}>
          Not now
        </button>
      </div>
    </aside>
  );
}

function Note({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <aside role="status" className="fixed bottom-4 left-4 z-50 rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink-2 shadow-lg">
      {text}{" "}
      <button type="button" className="ml-2 text-ink-3 underline underline-offset-4" onClick={onClose}>
        OK
      </button>
    </aside>
  );
}
