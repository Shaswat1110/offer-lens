import { describe, expect, it } from "vitest";
import { clientKey, createRateLimiter, enforceRateLimit } from "./ratelimit";

describe("rate limiter", () => {
  it("allows up to the limit then blocks", () => {
    const rl = createRateLimiter({ limit: 3, windowMs: 1000 });
    expect([1, 2, 3].map(() => rl.check("a", 0).ok)).toEqual([true, true, true]);
    const r = rl.check("a", 10);
    expect(r.ok).toBe(false);
    expect(r.remaining).toBe(0);
    expect(r.retryAfterSec).toBeGreaterThanOrEqual(1);
  });
  it("keeps keys separate", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(rl.check("a", 0).ok).toBe(true);
    expect(rl.check("b", 0).ok).toBe(true);
    expect(rl.check("a", 1).ok).toBe(false);
  });
  it("resets after the window", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000 });
    rl.check("a", 0);
    expect(rl.check("a", 500).ok).toBe(false);
    expect(rl.check("a", 1000).ok).toBe(true);
  });
  it("caps memory when many keys arrive", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 100_000, maxKeys: 5 });
    for (let i = 0; i < 50; i++) rl.check(`k${i}`, 0);
    // No crash and still working for a new key.
    expect(rl.check("fresh", 0).ok).toBe(true);
  });
  it("reads client key from proxy headers", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } });
    expect(clientKey(req)).toBe("1.2.3.4");
    expect(clientKey(new Request("http://x"))).toBe("anonymous");
  });
  it("returns a 429 response with Retry-After", async () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000 });
    const req = new Request("http://x", { headers: { "x-real-ip": "9.9.9.9" } });
    expect(enforceRateLimit(rl, req)).toBeNull();
    const res = enforceRateLimit(rl, req);
    expect(res?.status).toBe(429);
    expect(res?.headers.get("Retry-After")).toBeTruthy();
  });
});
