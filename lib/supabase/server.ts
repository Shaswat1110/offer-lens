import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "./env";

/** Server client bound to the visitor's cookies. Returns null in guest mode. */
export async function getServerSupabase(): Promise<SupabaseClient | null> {
  const env = getSupabasePublicEnv();
  if (!env) return null;
  const cookieStore = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** The verified user (checked with the Supabase Auth server, not just the cookie). */
export async function getCurrentUser() {
  const supabase = await getServerSupabase();
  if (!supabase) return { supabase: null, user: null } as const;
  const { data, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : data.user } as const;
}
