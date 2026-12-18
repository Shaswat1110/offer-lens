"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { adapters } from "@/lib/flow/adapters";
import { reduce, type FlowEvent } from "@/lib/flow/machine";
import { runStep } from "@/lib/flow/runner";
import type { FlowState } from "@/lib/flow/types";
import { getOfferStore } from "@/lib/storage";

type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
export type FlowAction = DistributiveOmit<FlowEvent, "at">;

/** Loads a flow from storage, saves every change, and runs the automatic steps. Stops at checkpoints. */
export function useFlow(id: string) {
  const [state, setState] = useState<FlowState | null>(null);
  const [missing, setMissing] = useState(false);
  /** Messages that existed at load. Only newer ones are streamed. */
  const [loadedCount, setLoadedCount] = useState(0);
  const inflight = useRef<string | null>(null);

  const stateRef = useRef<FlowState | null>(null);
  useEffect(() => {
    stateRef.current = state;
  });

  useEffect(() => {
    let live = true;
    getOfferStore()
      .get(id)
      .then((s) => {
        if (!live) return;
        // The page stays alive when you leave it. If work finished meanwhile, the copy in memory is newer than the saved one.
        const cur = stateRef.current;
        if (cur?.id === id && (!s || cur.updatedAt >= s.updatedAt)) return;
        if (s) {
          setLoadedCount(s.messages.length);
          setState(s);
        } else setMissing(true);
      });
    return () => {
      live = false;
    };
  }, [id]);

  // Persist every change, so a refresh keeps the pause.
  useEffect(() => {
    if (state) void getOfferStore().save(state);
  }, [state]);

  const step = state?.step;
  const done = state?.done;
  useEffect(() => {
    if (!state) return;
    const key = `${state.id}:${state.step}:${state.done}`;
    if (inflight.current === key) return;
    inflight.current = key;
    void runStep(state, adapters).then((ev) => {
      if (ev) setState((s) => (s ? reduce(s, ev) : s));
    });
    // state is read once per step change on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, done, state?.id]);

  const dispatch = useCallback((a: FlowAction) => {
    setState((s) => (s ? reduce(s, { ...a, at: new Date().toISOString() } as FlowEvent) : s));
  }, []);

  return { state, missing, dispatch, loadedCount };
}
