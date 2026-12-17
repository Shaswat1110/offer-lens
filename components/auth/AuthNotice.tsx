"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";

type Notice = { kind: "ok" | "error"; text: string };

/**
 * Tells the visitor what happened after sign-in. The callback route adds
 * ?signed_in=1 or ?auth_error=1 to the URL; we read it once, show a short
 * message and remove the parameter so a refresh does not repeat it.
 */
export function AuthNotice() {
  const { user } = useAuth();
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const ok = url.searchParams.has("signed_in");
    const bad = url.searchParams.has("auth_error");
    if (!ok && !bad) return;
    url.searchParams.delete("signed_in");
    url.searchParams.delete("auth_error");
    window.history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
    // No cleanup on purpose: in development React runs this effect twice, and the second run no longer sees the parameter.
    setTimeout(
      () =>
        setNotice(
          bad
            ? { kind: "error", text: "Sign-in did not work. Your work is safe on this device. Please try again, or use the email code instead." }
            : { kind: "ok", text: "You are signed in. Your offers will now be saved to your account." },
        ),
      0,
    );
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 9000);
    return () => clearTimeout(t);
  }, [notice]);

  if (!notice) return null;
  const text = notice.kind === "ok" && user?.email ? `Signed in as ${user.email}. Your offers will now be saved to your account.` : notice.text;
  return (
    <div role={notice.kind === "error" ? "alert" : "status"} className={`fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-lg border px-4 py-3 text-sm shadow-lg ${notice.kind === "error" ? "border-amber-300 bg-amber-50 text-amber-950" : "border-emerald-300 bg-emerald-50 text-emerald-950"}`}>
      <div className="flex items-start justify-between gap-3">
        <span>{text}</span>
        <button type="button" onClick={() => setNotice(null)} className="min-h-6 shrink-0 font-medium underline underline-offset-2" aria-label="Dismiss message">
          Close
        </button>
      </div>
    </div>
  );
}
