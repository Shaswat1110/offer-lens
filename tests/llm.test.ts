import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { callLLM, callLLMJson, extractJson, LLMError, streamLLM } from "@/lib/llm";
import { geminiBody, groqBody, json, mockNetwork, setKeys, sseResponse } from "./helpers";

const req = { system: "s", messages: [{ role: "user" as const, content: "hi" }], retryDelayMs: 0 };

beforeEach(() => setKeys({ gemini: "g", groq: "q" }));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("callLLM", () => {
  it("returns a clear error when no key is set", async () => {
    setKeys({});
    await expect(callLLM(req)).rejects.toMatchObject({ code: "no_keys" });
  });
  it("uses Gemini first and reports the model", async () => {
    mockNetwork({ gemini: () => json(geminiBody("hello")) });
    const r = await callLLM(req);
    expect(r).toMatchObject({ text: "hello", provider: "gemini", fellBack: false, usage: { inputTokens: 100, outputTokens: 50 } });
  });
  it("sends the key in a header, not the URL", async () => {
    const m = mockNetwork({ gemini: () => json(geminiBody("x")) });
    await callLLM(req);
    expect(String(m.mock.calls[0][0])).not.toContain("g?key");
    expect((m.mock.calls[0][1] as RequestInit).headers).toMatchObject({ "x-goog-api-key": "g" });
  });
  it("retries once on 429 then succeeds on the same model", async () => {
    let n = 0;
    const m = mockNetwork({ gemini: () => (n++ === 0 ? json({}, 429) : json(geminiBody("ok"))) });
    const r = await callLLM(req);
    expect(r.provider).toBe("gemini");
    expect(m).toHaveBeenCalledTimes(2);
  });
  it("falls back to Groq on repeated 429 and says so", async () => {
    mockNetwork({ gemini: () => json({}, 429), groq: () => json(groqBody("from groq")) });
    const r = await callLLM(req);
    expect(r).toMatchObject({ provider: "groq", fellBack: true, text: "from groq" });
    expect(r.attempts.filter((a) => a.provider === "gemini")).toHaveLength(2);
  });
  it("falls back on 5xx and on network errors", async () => {
    mockNetwork({ gemini: () => { throw new Error("socket"); }, groq: () => json(groqBody("ok")) });
    expect((await callLLM(req)).provider).toBe("groq");
    mockNetwork({ gemini: () => json({}, 503), groq: () => json(groqBody("ok")) });
    expect((await callLLM(req)).provider).toBe("groq");
  });
  it("does not retry a bad key (401) but still falls back", async () => {
    const m = mockNetwork({ gemini: () => json({}, 401), groq: () => json(groqBody("ok")) });
    await callLLM(req);
    expect(m).toHaveBeenCalledTimes(2);
  });
  it("times out a hanging request and falls back", async () => {
    vi.stubGlobal("fetch", vi.fn((url: string, init: RequestInit) =>
      String(url).includes("groq") ? Promise.resolve(json(groqBody("ok"))) : new Promise((_, rej) => init.signal!.addEventListener("abort", () => rej(new Error("aborted")))),
    ));
    const r = await callLLM({ ...req, timeoutMs: 20, retries: 0 });
    expect(r.provider).toBe("groq");
    expect(r.attempts[0].status).toBe("timeout");
  });
  it("throws all_failed when both fail", async () => {
    mockNetwork({ gemini: () => json({}, 500), groq: () => json({}, 429) });
    await expect(callLLM(req)).rejects.toMatchObject({ code: "all_failed" });
  });
  it("works with only a Groq key", async () => {
    setKeys({ groq: "q" });
    mockNetwork({ groq: () => json(groqBody("ok")) });
    const r = await callLLM(req);
    expect(r).toMatchObject({ provider: "groq", fellBack: false });
  });
});

describe("callLLMJson", () => {
  const schema = z.object({ a: z.number() });
  it("validates output and parses fenced JSON", async () => {
    mockNetwork({ gemini: () => json(geminiBody('Here:\n```json\n{"a": 3}\n```')) });
    expect((await callLLMJson(schema, req)).value).toEqual({ a: 3 });
  });
  it("tries the backup when the first answer fails the schema", async () => {
    mockNetwork({ gemini: () => json(geminiBody('{"a":"no"}')), groq: () => json(groqBody('{"a": 7}')) });
    const r = await callLLMJson(schema, req);
    expect(r).toMatchObject({ value: { a: 7 }, provider: "groq", fellBack: true });
  });
  it("throws bad_output when nobody returns valid JSON", async () => {
    mockNetwork({ gemini: () => json(geminiBody("nope")), groq: () => json(groqBody("nope")) });
    const e = await callLLMJson(schema, req).catch((x) => x);
    expect(e).toBeInstanceOf(LLMError);
    expect(e.code).toBe("bad_output");
  });
  it("extractJson finds the object in noise", () => {
    expect(extractJson('blah {"x":1} tail')).toEqual({ x: 1 });
  });
});

describe("streamLLM", () => {
  it("streams Gemini chunks", async () => {
    mockNetwork({ gemini: () => sseResponse([`data: ${JSON.stringify(geminiBody("Hel"))}`, "", `data: ${JSON.stringify(geminiBody("lo"))}`, ""]) });
    const s = await streamLLM(req);
    let out = "";
    for await (const c of s.stream) out += c;
    expect(out).toBe("Hello");
    expect(s.provider).toBe("gemini");
  });
  it("falls back to Groq stream when Gemini is limited", async () => {
    const chunk = (t: string) => `data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}`;
    mockNetwork({ gemini: () => json({}, 429), groq: () => sseResponse([chunk("A"), chunk("B"), "data: [DONE]"]) });
    const s = await streamLLM(req);
    let out = "";
    for await (const c of s.stream) out += c;
    expect(out).toBe("AB");
    expect(s.fellBack).toBe(true);
  });
});
