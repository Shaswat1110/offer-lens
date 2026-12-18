"use client";

import { useState } from "react";
import { clearLocalOffers } from "@/lib/storage";
import { useAuth } from "./AuthProvider";

/** Quiet account row for signed-in users: email, sign out, delete my data. Hidden for guests. */
export function AccountMenu() {
  const { user, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!user) return null;

  async function deleteMine(deleteAccount: boolean) {
    const ok = window.confirm(
      deleteAccount
        ? "Delete your account and all your saved offers, in your account and in this browser? This cannot be undone."
        : "Delete all your saved offers and decision logs, in your account and in this browser? This cannot be undone.",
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
      clearLocalOffers();
      setMsg("Done. Your data is deleted.");
      if (deleteAccount) await signOut();
      // Open chats still hold a copy in memory. A full page load (not a router push) clears them.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      setTimeout(() => window.location.assign("/"), 1200);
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
