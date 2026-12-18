import { z } from "zod";
import { getCurrentUser } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { accountLimiter, enforceRateLimit } from "@/lib/security/ratelimit";
import { parseJson, sameOrigin } from "@/lib/security/validate";

const Body = z.object({ deleteAccount: z.boolean().default(false), confirm: z.literal("DELETE") });

const noStore = { "Cache-Control": "no-store" };

// POST /api/account/delete  { confirm: "DELETE", deleteAccount?: boolean }
// Deletes every row of the signed-in user. With deleteAccount it also removes the login.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Forbidden" }, { status: 403, headers: noStore });
  const limited = enforceRateLimit(accountLimiter, req, "account-delete");
  if (limited) return limited;

  const { supabase, user } = await getCurrentUser();
  if (!supabase) return Response.json({ error: "Accounts are not enabled on this server." }, { status: 503, headers: noStore });
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401, headers: noStore });

  const body = await parseJson(req, Body, { maxBytes: 1024 });
  if (!body.ok) return body.response;

  // Delete rows with the user's own session: RLS guarantees only their rows are touched.
  const { error } = await supabase.rpc("delete_my_data");
  if (error) {
    console.error("delete_my_data failed:", error.code ?? "unknown");
    return Response.json({ error: "Could not delete your data. Please try again." }, { status: 500, headers: noStore });
  }

  let accountDeleted = false;
  if (body.data.deleteAccount) {
    const admin = getAdminSupabase();
    if (!admin) {
      return Response.json(
        { ok: true, rowsDeleted: true, accountDeleted: false, note: "Data deleted. Account removal needs the server key." },
        { headers: noStore },
      );
    }
    const { error: delErr } = await admin.auth.admin.deleteUser(user.id); // cascades to all tables
    if (delErr) {
      console.error("deleteUser failed:", delErr.status ?? "unknown");
      return Response.json({ error: "Data deleted, but the account could not be removed." }, { status: 500, headers: noStore });
    }
    accountDeleted = true;
  }

  // Deleting only the data keeps the founder signed in.
  if (accountDeleted) await supabase.auth.signOut().catch(() => {});
  return Response.json({ ok: true, rowsDeleted: true, accountDeleted }, { headers: noStore });
}
