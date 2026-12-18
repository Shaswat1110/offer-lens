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

/** Forgets the message once it was answered, so a refresh never sends it twice. */
export function dropFirst(id: string): void {
  try {
    sessionStorage.removeItem(key(id));
  } catch {
    /* nothing to forget */
  }
}

/** The message waiting for this chat. It stays until it was answered, so a refresh in between does not lose it. */
export function peekFirst(id: string): Queued | null {
  try {
    const raw = sessionStorage.getItem(key(id));
    if (!raw) return null;
    const q = JSON.parse(raw) as Queued;
    return typeof q?.text === "string" ? q : null;
  } catch {
    return null;
  }
}
