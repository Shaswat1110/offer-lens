import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "./env";

let cached: SupabaseClient | null = null;

/** Browser client. Returns null in guest mode (no env vars). */
export function getBrowserSupabase(): SupabaseClient | null {
  const env = getSupabasePublicEnv();
  if (!env) return null;
  cached ??= createBrowserClient(env.url, env.anonKey);
  return cached;
}
