// Live check of the cloud offer store with one throw-away user (deleted at the end).
// Run: node --env-file=.env.local scripts/smoke-cloud-store.ts
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
// @ts-expect-error Node needs the .ts extension here; the app build does not
import { createSupabaseOfferStore } from "../lib/storage-supabase.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const email = `smoke-${randomUUID().slice(0, 8)}@example.test`;
const password = randomUUID() + randomUUID();
const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
await client.auth.signInWithPassword({ email, password });
const store = createSupabaseOfferStore(client);
const id = randomUUID();
const at = new Date().toISOString();
const state = {
  version: 1, id, title: "Smoke offer", createdAt: at, updatedAt: at, step: "checkpoint1", done: false, rawText: "x", inputKind: "paste",
  draft: {}, priorities: [], asks: [], messages: [],
  checkpoints: { terms: { id: "terms", status: "waiting", edits: [{ field: "investment", from: 1, to: 2, at }] }, priorities: { id: "priorities", status: "waiting", edits: [] } },
} as never;
let ok = true;
const check = (n: string, c: boolean) => { console.log(`${c ? "PASS" : "FAIL"}: ${n}`); ok &&= c; };
try {
  await store.save(state);
  check("list returns saved offer", (await store.list()).some((s) => s.id === id));
  check("get returns it", (await store.get(id))?.title === "Smoke offer");
  const { data: d } = await client.from("decisions").select("field").eq("offer_id", id);
  check("decision log row written", d?.length === 1);
  await store.remove(id);
  check("remove works", (await store.get(id)) === null);
} finally {
  await admin.auth.admin.deleteUser(data.user!.id);
}
process.exit(ok ? 0 : 1);
