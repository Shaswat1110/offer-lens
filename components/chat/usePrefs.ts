"use client";
import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_PREFS, type Preferences } from "@/lib/flow/types";
import { loadPrefs, savePrefs } from "@/lib/storage";

const listeners = new Set<() => void>();
let cache: Preferences | null = null;

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function snapshot(): Preferences {
  return (cache ??= loadPrefs());
}

/** Preferences, remembered in localStorage. Server render uses the defaults. */
export function usePrefs(): [Preferences, (p: Partial<Preferences>) => void] {
  const prefs = useSyncExternalStore(subscribe, snapshot, () => DEFAULT_PREFS);
  const update = useCallback((p: Partial<Preferences>) => {
    cache = { ...snapshot(), ...p };
    savePrefs(cache);
    listeners.forEach((l) => l());
  }, []);
  return [prefs, update];
}
