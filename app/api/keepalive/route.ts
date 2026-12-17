import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { apiLimiter, enforceRateLimit } from "@/lib/security/ratelimit";

// Daily ping (Vercel cron, see vercel.json) so the free Supabase project does not pause.
// Safe to call publicly: it runs one tiny read-only function and returns no data.
export async function GET(req: Request) {
  const limited = enforceRateLimit(apiLimiter, req, "keepalive");
  if (limited) return limited;

  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const env = getSupabasePublicEnv();
  if (!env) return Response.json({ ok: true, supabase: "not-configured" }, { headers: { "Cache-Control": "no-store" } });

  const supabase = createClient(env.url, env.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.rpc("keepalive");
  if (error) {
    console.error("keepalive failed:", error.code ?? "unknown");
    return Response.json({ ok: false, supabase: "error" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ ok: true, supabase: "alive", at: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
