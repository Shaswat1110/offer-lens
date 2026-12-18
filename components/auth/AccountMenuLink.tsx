"use client";

import { useEffect, useRef } from "react";
import { AccountMenu } from "./AccountMenu";
import { useAuth } from "./AuthProvider";
import { useSignInDialog } from "./SignInDialog";

export const pillBtn =
  "inline-flex h-9 max-md:h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,transform,box-shadow] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Header entry: "Sign in" opens a dialog for guests; signed-in users get an account menu. Hidden when sign-in is not set up. */
export function AccountMenuLink() {
  const { configured, loading, user } = useAuth();
  const { open } = useSignInDialog();
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const d = menu.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  if (!configured || loading) return null;
  if (!user)
    return (
      <button type="button" onClick={() => open()} className={`${pillBtn} border-line-strong bg-surface/70 text-ink shadow-card backdrop-blur hover:border-ink-3 hover:bg-surface hover:shadow-float`}>
        Sign in
      </button>
    );
  const initial = (user.email ?? "?").slice(0, 1).toUpperCase();
  return (
    <details ref={menu} className="group relative">
      <summary className={`${pillBtn} cursor-pointer list-none border-line-strong bg-surface/70 text-ink shadow-card backdrop-blur hover:bg-surface [&::-webkit-details-marker]:hidden`}>
        <span className="grid size-5 place-items-center rounded-full bg-sage text-[11px] font-semibold text-white">{initial}</span>
        Account
      </summary>
      <div className="ol-enter absolute right-0 z-20 mt-2 w-72 rounded-xl border border-line bg-surface p-4 shadow-float">
        <AccountMenu />
      </div>
    </details>
  );
}
