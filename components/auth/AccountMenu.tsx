"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider";

/** Quiet account row for signed-in users: email, sign out, delete my data. Hidden for guests. */
export function AccountMenu({ onDeleted }: { onDeleted?: () => void }) {
  const { user, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!user) return null;

  async function deleteMine(deleteAccount: boolean) {
    const ok = window.confirm(
      deleteAccount
        ? "Delete all your saved offers AND your account? This cannot be undone."
        : "Delete all your saved offers and decision log? This cannot be undone.",
    );
    if (!ok) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE", deleteAccount }),
      });
      if (!res.ok) throw new Error();
      setMsg("Done. Your data is deleted.");
      onDeleted?.();
      if (deleteAccount) await signOut();
    } catch {
      setMsg("Could not delete. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 text-sm text-ink-2">
      <p>Signed in as {user.email}</p>
      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={() => void signOut()} className="underline underline-offset-4 hover:text-ink">Sign out</button>
        <button type="button" disabled={busy} onClick={() => void deleteMine(false)} className="underline underline-offset-4 hover:text-ink disabled:opacity-50">Delete my data</button>
        <button type="button" disabled={busy} onClick={() => void deleteMine(true)} className="underline underline-offset-4 hover:text-ink disabled:opacity-50">Delete my account</button>
      </div>
      <p role="status" aria-live="polite">{msg}</p>
    </div>
  );
}
