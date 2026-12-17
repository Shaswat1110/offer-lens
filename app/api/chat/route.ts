import { NextResponse } from "next/server";
import { streamLLM, LLMError } from "@/lib/llm";
import { buildSystemPrompt, cleanAttachment, cleanChat, guardMessage } from "@/lib/founder-chat";
import { clientIp, rateLimit } from "@/lib/ai-ratelimit";

const MAX_BODY_BYTES = 80_000; // chat history plus an attached file

function textStream(chunks: AsyncIterable<string> | string, headers: Record<string, string>) {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (typeof chunks === "string") controller.enqueue(enc.encode(chunks));
        else for await (const c of chunks) controller.enqueue(enc.encode(c));
      } catch {
        controller.enqueue(enc.encode("\n\n[The answer was cut off. Please try again.]"));
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", ...headers } });
}

export async function POST(req: Request) {
  const rl = rateLimit(`chat:${clientIp(req)}`, 20, 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Too many requests. Wait a moment." }, { status: 429, headers: { "retry-after": String(rl.retryAfterSec) } });

  const raw = await req.text().catch(() => "");
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: { messages?: unknown; terms?: unknown; attachment?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400 });
  }
  const clean = cleanChat(body);
  if ("error" in clean) return NextResponse.json({ error: clean.error }, { status: 400 });

  const att = cleanAttachment(body);
  if ("error" in att) return NextResponse.json({ error: att.error }, { status: att.status });

  const last = clean.messages[clean.messages.length - 1].content;
  const guarded = guardMessage(last);
  if (guarded) return textStream(guarded, { "x-model": "guard", "x-source": "rules" });

  try {
    const s = await streamLLM({
      system: buildSystemPrompt({ terms: body.terms, expand: clean.expand, attachment: att.attachment }),
      messages: clean.messages,
      maxTokens: clean.expand ? 900 : 400,
      temperature: 0.3,
    });
    return textStream(s.stream, { "x-model": `${s.provider}:${s.model}`, "x-fallback": String(s.fellBack), "x-source": "live" });
  } catch (e) {
    if (e instanceof LLMError) {
      const msg = e.code === "no_keys" ? "The chat AI is not set up on this server yet (no API key)." : "The free AI models are busy or over quota. Try again in a minute.";
      return NextResponse.json({ error: msg, code: e.code }, { status: 503 });
    }
    return NextResponse.json({ error: "Unexpected error." }, { status: 500 });
  }
}
