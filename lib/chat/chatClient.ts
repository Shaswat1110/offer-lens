// Browser side of POST /api/chat. Streams text and turns every failure into a plain message.

export type ChatTurn = { role: "user" | "assistant"; content: string };
/** The part of an attached file that goes to the server with a question. */
export type ChatAttachment = { name: string; kind: string; text: string };

/** What the server reads at most: about 1,500 tokens. Keep in step with MAX_ATTACHMENT_CHARS in lib/founder-chat.ts. */
export const SEND_ATTACHMENT_CHARS = 6000;

export class ChatFailure extends Error {}

export function messageForStatus(status: number, serverMsg?: string): string {
  if (status === 429) return "You are sending messages too fast. Wait a minute, then try again.";
  if (status === 503) return "The free AI is busy or out of quota right now. Try your question again in a minute. Typing your offer details still works.";
  if (status === 413 || status === 400) return serverMsg || "That message could not be sent. Try a shorter one.";
  return "The assistant could not answer. Try again in a moment.";
}

/** Streams the reply. Calls onText with the full text so far. Returns the final text. Throws ChatFailure with a user-safe message. */
export async function streamChat(opts: { messages: ChatTurn[]; terms?: unknown; attachment?: ChatAttachment | null; signal?: AbortSignal; onText?: (t: string) => void; fetchFn?: typeof fetch }): Promise<string> {
  const doFetch = opts.fetchFn ?? fetch;
  let res: Response;
  try {
    res = await doFetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: opts.messages, terms: opts.terms, ...(opts.attachment ? { attachment: { ...opts.attachment, text: opts.attachment.text.slice(0, SEND_ATTACHMENT_CHARS) } } : {}) }),
      signal: opts.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ChatFailure("Could not reach the server. Check your connection and try again.");
  }
  if (!res.ok) {
    let serverMsg: string | undefined;
    try {
      serverMsg = ((await res.json()) as { error?: string }).error;
    } catch {}
    throw new ChatFailure(messageForStatus(res.status, serverMsg));
  }
  if (!res.body) {
    const t = (await res.text()).trim();
    if (!t) throw new ChatFailure("The assistant sent an empty answer. Try again.");
    opts.onText?.(t);
    return t;
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += dec.decode(value, { stream: true });
      opts.onText?.(text);
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    if (!text.trim()) throw new ChatFailure("The answer was cut off. Try again.");
  }
  text = text.trim();
  if (!text) throw new ChatFailure("The assistant sent an empty answer. Try again.");
  return text;
}
