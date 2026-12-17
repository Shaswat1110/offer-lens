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
  signOut: () => Promise<void>;
};

const guestState: AuthState = {
  configured: false,
  loading: false,
  user: null,
  signInWithGoogle: async () => ({ error: "Sign-in is not available." }),
  signInWithEmail: async () => ({ error: "Sign-in is not available." }),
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
      .then(({ data }) => active && setUser(data.user ?? null))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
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

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setUser(null);
  }, [supabase]);

  const value = useMemo<AuthState>(
    () => ({ configured: Boolean(supabase), loading, user, signInWithGoogle, signInWithEmail, signOut }),
    [supabase, loading, user, signInWithGoogle, signInWithEmail, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
