// Hands the first message from the home page to the chat page. Lives in this tab only.
import type { FileAttachment } from "@/lib/flow/types";

export type Queued = { text: string; file?: FileAttachment };
const key = (id: string) => `offerlens.first.${id}`;

export function queueFirst(id: string, q: Queued): void {
  try {
    sessionStorage.setItem(key(id), JSON.stringify(q));
  } catch {
    /* storage blocked: the chat opens empty and the founder types again */
  }
}

/** Returns the message once, then forgets it, so a refresh never sends it twice. */
export function takeFirst(id: string): Queued | null {
  try {
    const raw = sessionStorage.getItem(key(id));
    if (!raw) return null;
    sessionStorage.removeItem(key(id));
    const q = JSON.parse(raw) as Queued;
    return typeof q?.text === "string" ? q : null;
  } catch {
    return null;
  }
}
