"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { FlowState } from "@/lib/flow/types";
import { setSignedIn } from "@/lib/offer-store";
import { localOfferStore, OFFERS_CHANGED } from "@/lib/storage";
import { createSupabaseOfferStore, importLocalOffers } from "@/lib/storage-supabase";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";

// Tells the offer store when someone signs in or out, and offers to add this browser's offers to the account.

/** Offers the founder chose not to add. Only those are never offered again. */
const declinedKey = (userId: string) => `offerlens.declined.${userId}`;
function declined(userId: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(declinedKey(userId)) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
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
    setSignedIn(!!userId);
    window.dispatchEvent(new Event(OFFERS_CHANGED));
    let live = true;
    if (userId && sb) {
      const no = declined(userId);
      void Promise.all([localOfferStore.list(), createSupabaseOfferStore(sb).list()])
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
