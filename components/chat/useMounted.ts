import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** False on the server and during hydration, true afterwards. Lets chart libraries skip server rendering. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}
