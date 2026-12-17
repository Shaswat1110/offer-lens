"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider";

/**
 * Quiet "Save my offers" link. Render it after the first analysis.
 * Renders nothing when sign-in is not configured or the user is already signed in.
 * Guests are never forced to use it.
 */
export function SaveOffersPrompt({ next = "/" }: { next?: string }) {
  const { configured, loading, user, signInWithGoogle, signInWithEmail } = useAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ kind: "idle" | "sent" | "error"; msg?: string }>({ kind: "idle" });

  if (!configured || loading || user) return null;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-ink-3 underline-offset-4 hover:text-ink hover:underline">
        Save my offers
      </button>
    );
  }

  return (
    <div className="max-w-sm space-y-3 text-sm" role="group" aria-label="Save my offers">
      <p className="text-ink-2">Sign in to keep your offers across devices. Optional. Your work is not lost if you skip it.</p>
      <button type="button" onClick={async () => { const r = await signInWithGoogle(next); if (r.error) setStatus({ kind: "error", msg: r.error }); }} className="text-ink underline underline-offset-4">
        Continue with Google
      </button>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await signInWithEmail(email, next);
          setStatus(r.error ? { kind: "error", msg: r.error } : { kind: "sent" });
        }}
      >
        <label className="sr-only" htmlFor="save-email">Email</label>
        <input id="save-email" type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="min-w-0 flex-1 rounded border border-line-strong px-2 py-1" />
        <button type="submit" className="text-ink underline underline-offset-4">Email me a link</button>
      </form>
      <p role="status" aria-live="polite" className={status.kind === "error" ? "text-bad" : "text-ink-2"}>
        {status.kind === "sent" ? "Check your inbox for the sign-in link." : status.msg}
      </p>
      <button type="button" onClick={() => setOpen(false)} className="text-ink-3 hover:text-ink">Not now</button>
    </div>
  );
}
