import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/security/validate";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const supabase = await getServerSupabase();
  await supabase?.auth.signOut();
  return NextResponse.redirect(new URL("/", request.url), 303);
}
