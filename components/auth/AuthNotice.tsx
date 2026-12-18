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
    <div role={notice.kind === "error" ? "alert" : "status"} className={`fixed inset-x-4 top-4 z-50 mx-auto max-w-md animate-[fadeUp_.25s_ease-out_both] rounded-3xl backdrop-blur-xl border px-5 py-3.5 text-sm shadow-[0_2px_4px_rgb(15_30_46/0.05),0_16px_40px_-8px_rgb(15_30_46/0.2)] motion-reduce:animate-none ${notice.kind === "error" ? "border-warn-line bg-warn-soft/90 text-warn" : "border-sage/40 bg-sage-soft/90 text-sage-ink"}`}>
      <div className="flex items-start justify-between gap-3">
        <span>{text}</span>
        <button type="button" onClick={() => setNotice(null)} className="min-h-6 shrink-0 rounded-full px-2 font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current" aria-label="Dismiss message">
          Close
        </button>
      </div>
    </div>
  );
}
