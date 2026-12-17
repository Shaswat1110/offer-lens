"use client";

import { AccountMenu } from "./AccountMenu";
import { useAuth } from "./AuthProvider";
import { GoogleIcon } from "./GoogleIcon";
import { useSignInDialog } from "./SignInDialog";

export const pillBtn =
  "inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-[background-color,border-color,transform,box-shadow] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Header entry: "Sign in" opens a dialog for guests; signed-in users get an account menu. Hidden when sign-in is not set up. */
export function AccountMenuLink() {
  const { configured, loading, user } = useAuth();
  const { open } = useSignInDialog();
  if (!configured || loading) return null;
  if (!user)
    return (
      <button type="button" onClick={() => open()} className={`${pillBtn} border-line-strong bg-surface/70 text-ink shadow-card backdrop-blur hover:border-ink-3 hover:bg-surface hover:shadow-float`}>
        <GoogleIcon className="size-4" />
        Sign in
      </button>
    );
  const initial = (user.email ?? "?").slice(0, 1).toUpperCase();
  return (
    <details className="group relative">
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
