import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/session";

// Next 16 "proxy" (was middleware). Only job: keep the Supabase login cookie fresh.
// No page is ever blocked: sign-in is optional and guests always get through.
export async function proxy(request: NextRequest) {
  return refreshSession(request, NextResponse.next({ request }));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
