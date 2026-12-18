"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { getBrowserSupabase } from "@/lib/supabase/client";

export type AuthState = {
  /** false when Supabase env vars are missing: the app is guest-only. */
  configured: boolean;
  loading: boolean;
  user: User | null;
  signInWithGoogle: (next?: string) => Promise<{ error?: string }>;
  signInWithEmail: (email: string, next?: string) => Promise<{ error?: string }>;
  /** Checks the 6-digit code from the sign-in email. */
  verifyEmailCode: (email: string, code: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
};

const guestState: AuthState = {
  configured: false,
  loading: false,
  user: null,
  signInWithGoogle: async () => ({ error: "Sign-in is not available." }),
  signInWithEmail: async () => ({ error: "Sign-in is not available." }),
  verifyEmailCode: async () => ({ error: "Sign-in is not available." }),
  signOut: async () => {},
};

const AuthContext = createContext<AuthState>(guestState);

/** Works without a provider too: you then get guest state. Guests are never blocked. */
export function useAuth(): AuthState {
  return useContext(AuthContext);
}

function callbackUrl(next = "/") {
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(safe)}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => (typeof window === "undefined" ? null : getBrowserSupabase()), []);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active) return;
        // Only a clear "not signed in" signs you out here. A network problem keeps the session from the cookie.
        if (data.user) setUser(data.user);
        else if (!error || error.name === "AuthSessionMissingError" || error.status === 401 || error.status === 403) setUser(null);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "INITIAL_SESSION" && session) setLoading(false);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  const signInWithGoogle = useCallback(
    async (next?: string) => {
      if (!supabase) return { error: "Sign-in is not available." };
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl(next) },
      });
      return error ? { error: "Google sign-in failed. Please try again." } : {};
    },
    [supabase],
  );

  const signInWithEmail = useCallback(
    async (email: string, next?: string) => {
      if (!supabase) return { error: "Sign-in is not available." };
      const trimmed = email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || trimmed.length > 254) return { error: "Enter a valid email." };
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { emailRedirectTo: callbackUrl(next), shouldCreateUser: true },
      });
      return error ? { error: "Could not send the link. Please try again in a minute." } : {};
    },
    [supabase],
  );

  const verifyEmailCode = useCallback(
    async (email: string, code: string) => {
      if (!supabase) return { error: "Sign-in is not available." };
      const token = code.replace(/\s/g, "");
      if (!/^\d{6,8}$/.test(token)) return { error: "Enter the code from the email." };
      const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "email" });
      if (error) return { error: "That code did not work. Check it or ask for a new one." };
      setUser(data.user ?? null);
      return {};
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setUser(null);
  }, [supabase]);

  const value = useMemo<AuthState>(
    () => ({ configured: Boolean(supabase), loading, user, signInWithGoogle, signInWithEmail, verifyEmailCode, signOut }),
    [supabase, loading, user, signInWithGoogle, signInWithEmail, verifyEmailCode, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
