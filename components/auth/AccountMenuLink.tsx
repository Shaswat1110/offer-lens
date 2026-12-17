"use client";

import { AccountMenu } from "./AccountMenu";
import { useAuth } from "./AuthProvider";
import { SaveOffersPrompt } from "./SaveOffersPrompt";

/** Header entry: "Sign in" for guests, an account menu when signed in. Renders nothing when sign-in is not set up. */
export function AccountMenuLink() {
  const { configured, loading, user } = useAuth();
  if (!configured || loading) return null;
  return (
    <details className="group relative">
      <summary className="cursor-pointer list-none rounded-md text-sm text-ink-2 underline decoration-transparent underline-offset-4 transition-colors hover:text-ink hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        {user ? "Account" : "Sign in"}
      </summary>
      <div className="ol-enter absolute right-0 z-20 mt-2 w-72 rounded-xl border border-line bg-surface p-4 shadow-float">
        {user ? <AccountMenu /> : <SaveOffersPrompt />}
      </div>
    </details>
  );
}
