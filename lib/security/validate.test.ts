import { describe, expect, it } from "vitest";
import { z } from "zod";
import { cleanText, parseJson, readBodyLimited, safeNextPath, sameOrigin } from "./validate";

const json = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api", { method: "POST", body, headers: { "content-type": "application/json", ...headers } });

describe("parseJson", () => {
  const S = z.object({ name: z.string().min(1) });
  it("accepts valid JSON", async () => {
    const r = await parseJson(json('{"name":"x"}'), S);
    expect(r).toEqual({ ok: true, data: { name: "x" } });
  });
  it("rejects wrong content type with 415", async () => {
    const r = await parseJson(new Request("http://x", { method: "POST", body: "{}", headers: { "content-type": "text/plain" } }), S);
    expect(!r.ok && r.response.status).toBe(415);
  });
  it("rejects bad JSON with 400", async () => {
    const r = await parseJson(json("{nope"), S);
    expect(!r.ok && r.response.status).toBe(400);
  });
  it("rejects schema violations with 400 and issues", async () => {
    const r = await parseJson(json('{"name":""}'), S);
    expect(!r.ok && r.response.status).toBe(400);
    if (!r.ok) expect((await r.response.json()).issues.length).toBeGreaterThan(0);
  });
  it("rejects oversize bodies with 413", async () => {
    const r = await parseJson(json(JSON.stringify({ name: "x".repeat(2000) })), S, { maxBytes: 100 });
    expect(!r.ok && r.response.status).toBe(413);
  });
});

describe("readBodyLimited", () => {
  it("blocks a streamed body that lies about Content-Length", async () => {
    const stream = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode("a".repeat(500)));
        c.close();
      },
    });
    const req = new Request("http://x", { method: "POST", body: stream, duplex: "half" } as RequestInit);
    const r = await readBodyLimited(req, 100);
    expect(!r.ok && r.response.status).toBe(413);
  });
});

describe("sameOrigin", () => {
  it("allows no Origin, same host; blocks other hosts", () => {
    expect(sameOrigin(new Request("http://a.com/x", { headers: { host: "a.com" } }))).toBe(true);
    expect(sameOrigin(new Request("http://a.com/x", { headers: { origin: "https://a.com", host: "a.com" } }))).toBe(true);
    expect(sameOrigin(new Request("http://a.com/x", { headers: { origin: "https://evil.com", host: "a.com" } }))).toBe(false);
    expect(sameOrigin(new Request("http://a.com/x", { headers: { origin: "not a url", host: "a.com" } }))).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("blocks open redirects", () => {
    expect(safeNextPath("/chat")).toBe("/chat");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});

describe("cleanText", () => {
  it("strips control characters and caps length", () => {
    expect(cleanText("a\u0000b\u0007c\nd", 10)).toBe("abc\nd");
    expect(cleanText("x".repeat(50), 5)).toBe("xxxxx");
  });
});
