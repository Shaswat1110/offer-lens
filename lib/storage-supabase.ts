// Cloud storage for signed-in users. Same shape as the guest store in lib/storage.ts (OfferStore).
// Every call runs as the signed-in user, so Row Level Security limits it to that user's rows.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FlowState } from "@/lib/flow/types";
import type { OfferStore } from "@/lib/storage";

const MAX_STATE_BYTES = 900_000; // database limit is 1 MB

const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

function asState(raw: unknown): FlowState | null {
  const v = raw as FlowState | null;
  return v && v.version === 1 && typeof v.id === "string" && Array.isArray(v.messages) ? v : null;
}

/** Shrink a state that is too large for the database: drop the pasted source text first. */
function fit(state: FlowState): FlowState {
  if (JSON.stringify(state).length <= MAX_STATE_BYTES) return state;
  return { ...state, rawText: state.rawText.slice(0, 2000) };
}

type Saving = { latest: FlowState; done: Promise<void> };

export function createSupabaseOfferStore(supabase: SupabaseClient): OfferStore {
  const loggedEdits = new Map<string, number>();
  const saving = new Map<string, Saving>();

  async function syncDecisions(state: FlowState) {
    const edits = [
      ...state.checkpoints.terms.edits.map((e) => ({ ...e, checkpoint: "terms" })),
      ...state.checkpoints.priorities.edits.map((e) => ({ ...e, checkpoint: "priorities" })),
    ];
    if (loggedEdits.get(state.id) === edits.length) return;
    // Small list: replace the whole log for this offer so it always matches the chat.
    await supabase.from("decisions").delete().eq("offer_id", state.id);
    if (edits.length) {
      const { error } = await supabase.from("decisions").insert(
        edits.map((e) => ({
          offer_id: state.id,
          field: `${e.checkpoint}:${String(e.field)}`.slice(0, 100),
          from_value: e.from ?? null,
          to_value: e.to ?? null,
          at: e.at,
        })),
      );
      if (error) return;
    }
    loggedEdits.set(state.id, edits.length);
  }

  return {
    async list() {
      await Promise.all([...saving.values()].map((j) => j.done.catch(() => {})));
      const { data, error } = await supabase.from("offers").select("state").not("state", "is", null).limit(200);
      if (error) throw new Error("Could not load saved offers.");
      return (data ?? [])
        .map((r) => asState((r as { state: unknown }).state))
        .filter((s): s is FlowState => s !== null)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async get(id) {
      if (!isUuid(id)) return null;
      await saving.get(id)?.done.catch(() => {});
      const { data, error } = await supabase.from("offers").select("state").eq("id", id).maybeSingle();
      if (error) throw new Error("Could not load the offer."); // the caller falls back to this browser
      if (!data) return null;
      return asState((data as { state: unknown }).state);
    },

    /** Saves run one at a time per chat, and the newest state always wins. Without this, two quick saves could finish in the wrong order. */
    save(state) {
      if (!isUuid(state.id)) return Promise.resolve(); // chat ids are UUIDs; anything else cannot be stored
      const running = saving.get(state.id);
      if (running) {
        running.latest = state;
        return running.done;
      }
      const job: Saving = { latest: state, done: Promise.resolve() };
      saving.set(state.id, job);
      job.done = (async () => {
        try {
          for (;;) {
            const s = job.latest;
            await write(s);
            if (job.latest === s) return;
          }
        } finally {
          saving.delete(state.id);
        }
      })();
      return job.done;
    },

    async remove(id) {
      if (!isUuid(id)) return;
      await saving.get(id)?.done.catch(() => {});
      const { error } = await supabase.from("offers").delete().eq("id", id);
      if (error) throw new Error("Could not delete the offer.");
    },
  };

  async function write(state: FlowState): Promise<void> {
      const s = fit(state);
      // user_id is filled by the database default (auth.uid()) and checked by RLS.
      const { error } = await supabase.from("offers").upsert({
        id: s.id,
        name: (s.title || "Untitled offer").slice(0, 200),
        terms: s.terms ?? {},
        extraction: s.extraction ?? null,
        state: s,
        created_at: s.createdAt,
      });
      if (error) throw new Error("Could not save the offer.");
      await syncDecisions(s).catch(() => {}); // the log also lives inside the chat state
  }
}

/**
 * Copies offers saved in this browser to the account. Skips ids already in the cloud.
 * Returns how many were imported. The caller decides whether to clear the local copies.
 */
export async function importLocalOffers(cloud: OfferStore, local: FlowState[]): Promise<number> {
  const existing = new Set((await cloud.list()).map((o) => o.id));
  const fresh = local.filter((o) => !existing.has(o.id) && isUuid(o.id));
  // Five at a time: quick, without flooding the free database.
  for (let i = 0; i < fresh.length; i += 5) await Promise.all(fresh.slice(i, i + 5).map((o) => cloud.save(o)));
  return fresh.length;
}
