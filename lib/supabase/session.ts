import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "./env";

/** Used by proxy.ts: refreshes the auth cookie. Does nothing in guest mode. */
export async function refreshSession(request: NextRequest, response: NextResponse): Promise<NextResponse> {
  const env = getSupabasePublicEnv();
  if (!env) return response;
  // Skip the network call for visitors with no Supabase cookie (all guests).
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!hasAuthCookie) return response;

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value, options } of list) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  try {
    await supabase.auth.getUser(); // triggers token refresh when needed
  } catch {
    // Supabase unreachable: keep serving the page as a guest.
  }
  return response;
}
