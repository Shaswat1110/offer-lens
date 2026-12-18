"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChatFailure, streamChat, type ChatAttachment, type ChatTurn } from "@/lib/chat/chatClient";

/** Free Q&A against POST /api/chat. Holds only the live reply; the caller saves the finished turn. */
export function useSmallTalk() {
  const [question, setQuestion] = useState<string | null>(null);
  const [partial, setPartial] = useState("");
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const busy = question !== null;

  useEffect(() => () => abort.current?.abort(), []);

  /** Resolves with the full answer, or null when it failed (the plain message is in `error`). */
  const ask = useCallback(async (text: string, history: ChatTurn[], terms?: unknown, attachment?: ChatAttachment | null): Promise<string | null> => {
    const ctl = new AbortController();
    abort.current = ctl;
    setError(null);
    setPartial("");
    setQuestion(text);
    try {
      return await streamChat({ messages: [...history, { role: "user", content: text }], terms, attachment, signal: ctl.signal, onText: setPartial });
    } catch (e) {
      if (!ctl.signal.aborted) setError(e instanceof ChatFailure ? e.message : "The assistant could not answer. Try again in a moment.");
      return null;
    } finally {
      // Also after an abort (you left the page), or the chat would stay on "Thinking" for ever.
      if (abort.current === ctl) {
        setQuestion(null);
        setPartial("");
      }
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);
  return { ask, busy, question, partial, error, clearError };
}
