import { describe, expect, it } from "vitest";
import { ChatFailure, messageForStatus, streamChat } from "./chatClient";

const json = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
const history = [{ role: "user" as const, content: "hi" }];

describe("chat client", () => {
  it("maps 429 and 503 to plain messages", () => {
    expect(messageForStatus(429)).toMatch(/too fast/);
    expect(messageForStatus(503)).toMatch(/busy|quota/);
    expect(messageForStatus(500)).toMatch(/could not answer/);
  });
  it("throws ChatFailure on 429 and 503", async () => {
    await expect(streamChat({ messages: history, fetchFn: json(429, { error: "x" }) })).rejects.toThrow(ChatFailure);
    await expect(streamChat({ messages: history, fetchFn: json(503, { error: "x" }) })).rejects.toThrow(/busy|quota/);
  });
  it("handles a network failure", async () => {
    const f = (async () => { throw new TypeError("fail"); }) as unknown as typeof fetch;
    await expect(streamChat({ messages: history, fetchFn: f })).rejects.toThrow(/Could not reach/);
  });
  it("streams chunks and returns the text", async () => {
    const f = (async () => new Response(new ReadableStream({ start(c) { const e = new TextEncoder(); c.enqueue(e.encode("Go ")); c.enqueue(e.encode("ahead.")); c.close(); } }))) as unknown as typeof fetch;
    const seen: string[] = [];
    expect(await streamChat({ messages: history, fetchFn: f, onText: (t) => seen.push(t) })).toBe("Go ahead.");
    expect(seen.at(-1)).toBe("Go ahead.");
  });
  it("rejects an empty answer", async () => {
    const f = (async () => new Response("   ")) as unknown as typeof fetch;
    await expect(streamChat({ messages: history, fetchFn: f })).rejects.toThrow(/empty/);
  });
});
