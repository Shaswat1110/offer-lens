// Live RLS test against a real Supabase project, using two throw-away users.
// Needs in the environment (e.g. .env.local loaded with `node --env-file=.env.local`):
//   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
// Run: npm run test:rls   (never run it against data you care about; it creates and deletes 2 test users)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}: ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failures += 1;
}

async function makeUser(admin: SupabaseClient, label: string) {
  const email = `rls-${label}-${randomUUID().slice(0, 8)}@example.test`;
  const password = `${randomUUID()}${randomUUID()}`; // random, throw-away
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  const client = createClient(url!, anon!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: signInErr } = await client.auth.signInWithPassword({ email, password });
  if (signInErr) throw new Error(`signIn failed: ${signInErr.message}`);
  return { id: data.user.id, client };
}

async function main() {
  if (!url || !anon || !service) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY. Nothing was tested.");
    process.exit(2);
  }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const a = await makeUser(admin, "a");
  const b = await makeUser(admin, "b");
  try {
    const ins = await a.client.from("offers").insert({ name: "A offer", terms: { investment: 1 } }).select().single();
    check("A can insert an offer", !ins.error && !!ins.data, ins.error?.message);
    const offerId = ins.data?.id as string;

    const forged = await a.client.from("offers").insert({ user_id: b.id, name: "forged", terms: {} });
    check("A cannot insert a row owned by B", !!forged.error);

    const bList = await b.client.from("offers").select("id");
    check("B sees none of A's offers", !bList.error && bList.data?.length === 0, JSON.stringify(bList.data));

    const bUpd = await b.client.from("offers").update({ name: "hacked" }).eq("id", offerId).select();
    check("B cannot update A's offer", !bUpd.error && bUpd.data?.length === 0);

    const bDel = await b.client.from("offers").delete().eq("id", offerId).select();
    check("B cannot delete A's offer", !bDel.error && bDel.data?.length === 0);

    const bDec = await b.client.from("decisions").insert({ offer_id: offerId, field: "x" });
    check("B cannot attach a decision to A's offer", !!bDec.error);

    const anonClient = createClient(url, anon, { auth: { persistSession: false } });
    const anonRead = await anonClient.from("offers").select("id");
    check("Signed-out visitor cannot read offers", !!anonRead.error || anonRead.data?.length === 0);

    const aStill = await a.client.from("offers").select("id");
    check("A still sees own offer", aStill.data?.length === 1);

    await b.client.rpc("delete_my_data");
    const aAfter = await a.client.from("offers").select("id");
    check("B's delete_my_data leaves A's rows", aAfter.data?.length === 1);

    await a.client.rpc("delete_my_data");
    const aGone = await a.client.from("offers").select("id");
    check("A's delete_my_data removes A's rows", aGone.data?.length === 0);
  } finally {
    await admin.auth.admin.deleteUser(a.id);
    await admin.auth.admin.deleteUser(b.id);
  }
  console.log(failures === 0 ? "\nAll RLS checks passed." : `\n${failures} RLS check(s) FAILED.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
