/* eslint-disable @typescript-eslint/no-unused-vars */
import { vi } from "vitest";

export const geminiBody = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } });
export const groqBody = (text: string) => ({ choices: [{ message: { content: text } }], usage: { prompt_tokens: 100, completion_tokens: 50 } });
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** Routes fetch by URL host. Returns the mock so tests can inspect calls. */
export function mockNetwork(handlers: { gemini?: () => Response | Promise<Response>; groq?: () => Response | Promise<Response> }) {
  const m = vi.fn(async (url: string | URL | Request, ..._rest: unknown[]) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) return handlers.gemini ? handlers.gemini() : json({}, 500);
    if (u.includes("api.groq.com")) return handlers.groq ? handlers.groq() : json({}, 500);
    throw new Error(`unexpected network call: ${u}`);
  });
  vi.stubGlobal("fetch", m);
  return m;
}

export function sseResponse(lines: string[]) {
  const enc = new TextEncoder();
  return new Response(new ReadableStream({ start(c) { for (const l of lines) c.enqueue(enc.encode(l + "\n")); c.close(); } }), { status: 200 });
}

export function setKeys(k: { gemini?: string; groq?: string }) {
  vi.stubEnv("GEMINI_API_KEY", k.gemini ?? "");
  vi.stubEnv("GROQ_API_KEY", k.groq ?? "");
}
