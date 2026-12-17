"use client";

import { useEffect, useState } from "react";
import type { FlowState } from "@/lib/flow/types";
import { localOfferStore, setOfferStore, type OfferStore } from "@/lib/storage";
import { createSupabaseOfferStore, importLocalOffers } from "@/lib/storage-supabase";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";

// Chooses where offers are stored: this browser (guests) or the account (signed in).
// Guest mode never loads Supabase: when it is not configured this file changes nothing.

const WAIT_MS = 4000; // never block the chat longer than this if sign-in check is slow
const importedKey = (userId: string) => `offerlens.imported.${userId}`;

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
      return hit ?? (active === localOfferStore ? null : localOfferStore.get(id));
    },
    save: (state) => run((s) => s.save(state)),
    remove: async (id) => {
      await run((s) => s.remove(id));
    },
  });
}

export function StorageBridge() {
  const { configured, loading, user } = useAuth();
  const [pending, setPending] = useState<FlowState[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!configured || loading) return;
    const sb = getBrowserSupabase();
    active = userId && sb ? createSupabaseOfferStore(sb) : localOfferStore;
    release();
    let live = true;
    if (userId && localStorage.getItem(importedKey(userId)) === null) {
      void localOfferStore.list().then((l) => live && setPending(l));
    }
    return () => {
      live = false;
    };
  }, [configured, loading, userId]);

  if (!userId || pending.length === 0) return msg ? <Note text={msg} onClose={() => setMsg(null)} /> : null;

  const dismiss = (flag: string) => {
    localStorage.setItem(importedKey(userId), flag);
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
            if (!sb) return;
            try {
              const n = await importLocalOffers(createSupabaseOfferStore(sb), pending);
              dismiss("done");
              setMsg(`Added ${n} offer${n === 1 ? "" : "s"} to your account.`);
            } catch {
              setMsg("Could not import right now. Your offers are still in this browser.");
            }
          }}
        >
          Add to my account
        </button>
        <button type="button" className="text-ink-3 underline underline-offset-4" onClick={() => dismiss("skipped")}>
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
