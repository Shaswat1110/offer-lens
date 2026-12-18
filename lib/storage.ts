import { DEFAULT_PREFS, type FlowState, type Preferences } from "@/lib/flow/types";

/**
 * Storage interface for saved offers. The default is localStorage.
 * The auth session can call setOfferStore() with a Supabase-backed version that has the same shape.
 */
export interface OfferStore {
  list(): Promise<FlowState[]>;
  get(id: string): Promise<FlowState | null>;
  save(state: FlowState): Promise<void>;
  remove(id: string): Promise<void>;
}

const PREFIX = "offerlens.offer.";
const PREFS_KEY = "offerlens.prefs";

function ls(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export const localOfferStore: OfferStore = {
  async list() {
    const s = ls();
    if (!s) return [];
    const out: FlowState[] = [];
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k?.startsWith(PREFIX)) {
        const v = parse(s.getItem(k));
        if (v) out.push(v);
      }
    }
    return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async get(id) {
    return parse(ls()?.getItem(PREFIX + id) ?? null);
  },
  async save(state) {
    try {
      ls()?.setItem(PREFIX + state.id, JSON.stringify(state));
    } catch {
      /* storage full or blocked: the chat still works for this visit */
    }
  },
  async remove(id) {
    ls()?.removeItem(PREFIX + id);
  },
};

function parse(raw: string | null): FlowState | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as FlowState;
    return v && v.version === 1 && typeof v.id === "string" && Array.isArray(v.messages) ? v : null;
  } catch {
    return null;
  }
}

/** Removes every offer kept in this browser. Used by "Delete my data". */
export function clearLocalOffers(): void {
  const s = ls();
  if (!s) return;
  for (const k of Object.keys(s)) if (k.startsWith(PREFIX)) s.removeItem(k);
}

/** Tells open pages that the list of saved offers changed. */
export const OFFERS_CHANGED = "offerlens:changed";

let current: OfferStore = localOfferStore;
export const getOfferStore = (): OfferStore => current;
export const setOfferStore = (s: OfferStore) => {
  current = s;
};

export function loadPrefs(): Preferences {
  try {
    const v = JSON.parse(ls()?.getItem(PREFS_KEY) ?? "null");
    return {
      length: v?.length === "detailed" ? "detailed" : "short",
      tone: v?.tone === "formal" ? "formal" : "plain",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(p: Preferences) {
  try {
    ls()?.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
