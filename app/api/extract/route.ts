import { NextResponse } from "next/server";
import { z } from "zod";
import { extractTerms, ExtractError, MAX_DOC_CHARS } from "@/lib/extract";
import { clientIp, rateLimit } from "@/lib/ai-ratelimit";

const MAX_BODY_BYTES = 80_000;
const Body = z.object({ text: z.string().min(1) });

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`extract:${ip}`, 6, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests. Wait a moment and try again." }, { status: 429, headers: { "retry-after": String(rl.retryAfterSec) } });
  }
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BODY_BYTES) return NextResponse.json({ error: "Request is too large." }, { status: 413 });

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return NextResponse.json({ error: "Could not read the request." }, { status: 400 });
  }
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(JSON.parse(raw));
  } catch {
    return NextResponse.json({ error: 'Send JSON like {"text": "..."}.' }, { status: 400 });
  }

  try {
    const out = await extractTerms(body.text);
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof ExtractError) {
      const status = e.code === "too_large" ? 413 : e.code === "empty" ? 400 : 503;
      return NextResponse.json({ error: e.message, code: e.code, limit: MAX_DOC_CHARS }, { status });
    }
    return NextResponse.json({ error: "Unexpected error while reading the document." }, { status: 500 });
  }
}
