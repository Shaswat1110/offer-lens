"use client";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { Message } from "@/lib/flow/types";
import { FileChip } from "./Attach";
import { RichText } from "./RichText";
import { Toggle } from "./ui";

/** Reveals text word by word. Shows all at once when the user prefers reduced motion. */
function StreamText({ text, stream }: { text: string; stream: boolean }) {
  const words = text.split(/(\s+)/);
  const [n, setN] = useState(stream ? 0 : words.length);
  useEffect(() => {
    if (!stream || n >= words.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setN(words.length), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setN((x) => Math.min(words.length, x + 3)), 18);
    return () => clearTimeout(t);
  }, [n, stream, words.length]);
  return <RichText text={words.slice(0, n).join("")} />;
}

/** Three dots while an answer is on its way. */
export function TypingBubble({ label }: { label: string }) {
  return (
    <div className="ol-enter flex justify-start">
      <div role="status" className="ol-bubble-ai inline-flex items-center gap-2 text-sm text-ink-3">
        <span aria-hidden className="inline-flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="ol-dot size-1.5 rounded-full bg-[var(--ol-gold,#C9A24A)]" />
          ))}
        </span>
        {label}
      </div>
    </div>
  );
}

type Props = { message: Message; stream: boolean; startOpen: boolean; children?: ReactNode };

export function MessageBubble({ message, stream, startOpen, children }: Props) {
  const [more, setMore] = useState(startOpen);
  const [sources, setSources] = useState(false);
  const [formula, setFormula] = useState(false);
  const uid = useId();
  const mine = message.role === "user";

  return (
    <div className={`ol-enter flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`min-w-0 space-y-2 text-sm ${mine ? "ol-bubble-me max-w-[88%]" : "ol-bubble-ai w-full max-w-[96%] text-ink-2"}`}>
        {message.attachment && <FileChip file={message.attachment} tone="dark" />}
        <div>
          <StreamText text={message.text} stream={stream} />
        </div>
        {!mine && (message.more || message.sources?.length || message.formula) && (
          <div className="flex flex-wrap gap-x-3 gap-y-0">
            {message.more && (
              <Toggle open={more} onClick={() => setMore((v) => !v)} controls={`${uid}-more`}>
                {more ? "Collapse" : "Expand"}
              </Toggle>
            )}
            {message.sources?.length ? (
              <Toggle open={sources} onClick={() => setSources((v) => !v)} controls={`${uid}-src`}>
                {sources ? "Hide sources" : "Show sources"}
              </Toggle>
            ) : null}
            {message.formula && (
              <Toggle open={formula} onClick={() => setFormula((v) => !v)} controls={`${uid}-f`}>
                {formula ? "Hide formula" : "Show formula"}
              </Toggle>
            )}
          </div>
        )}
        {more && message.more && (
          <div id={`${uid}-more`} className="ol-enter rounded-2xl border border-line bg-soft/70 p-3.5 text-ink-2">
            <RichText text={message.more} />
          </div>
        )}
        {sources && message.sources && (
          <ul id={`${uid}-src`} className="ol-enter space-y-1.5 rounded-2xl bg-soft p-3.5 text-xs text-ink-2">
            {message.sources.map((s) => (
              <li key={s.label} className="ol-quote">
                <span className="font-medium not-italic">{s.label}:</span> <q>{s.quote}</q>
              </li>
            ))}
          </ul>
        )}
        {formula && message.formula && (
          <code id={`${uid}-f`} className="ol-enter block rounded-2xl bg-soft p-3.5 font-mono text-xs text-ink-2">
            {message.formula}
          </code>
        )}
        {children}
      </div>
    </div>
  );
}
