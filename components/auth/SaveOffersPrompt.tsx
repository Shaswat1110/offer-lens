"use client";

import { useAuth } from "./AuthProvider";
import { useSignInDialog } from "./SignInDialog";

/**
 * Quiet "Save my offers" link. Opens the sign-in dialog; nothing appears until it is clicked.
 * Renders nothing when sign-in is not configured or the user is already signed in.
 * Guests are never forced to use it.
 */
export function SaveOffersPrompt({ next = "/" }: { next?: string }) {
  const { configured, loading, user } = useAuth();
  const { open } = useSignInDialog();
  if (!configured || loading || user) return null;
  return (
    <button type="button" onClick={() => open(next)} className="rounded-md max-md:min-h-11 text-sm font-medium text-ink-2 underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      Save my offers
    </button>
  );
}
