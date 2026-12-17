// Small fixed-window rate limiter. In-memory, no dependencies, no Node-only APIs.
// Limits are per server instance. That is enough to stop casual abuse on the free tier;
// it is not a replacement for a firewall. Instances are reused on Vercel (Fluid Compute).

export type RateLimitResult = { ok: boolean; limit: number; remaining: number; resetAt: number; retryAfterSec: number };

export type RateLimiter = {
  check(key: string, now?: number): RateLimitResult;
  reset(): void;
};

export function createRateLimiter(opts: { limit: number; windowMs: number; maxKeys?: number }): RateLimiter {
  const { limit, windowMs } = opts;
  const maxKeys = opts.maxKeys ?? 10_000;
  const hits = new Map<string, { count: number; resetAt: number }>();

  function sweep(now: number) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    // Still too big (an attack with many keys): drop the oldest entries.
    while (hits.size > maxKeys) {
      const first = hits.keys().next().value;
      if (first === undefined) break;
      hits.delete(first);
    }
  }

  return {
    check(key, now = Date.now()) {
      if (hits.size >= maxKeys) sweep(now);
      let entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + windowMs };
        hits.set(key, entry);
      }
      entry.count += 1;
      const ok = entry.count <= limit;
      return {
        ok,
        limit,
        remaining: Math.max(0, limit - entry.count),
        resetAt: entry.resetAt,
        retryAfterSec: ok ? 0 : Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    },
    reset() {
      hits.clear();
    },
  };
}

/** Best-effort client id from proxy headers. Falls back to one shared bucket. */
export function clientKey(req: Request): string {
  const h = req.headers;
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return h.get("x-real-ip")?.trim() || fwd || "anonymous";
}

/** Returns a 429 Response when the caller is over the limit, otherwise null. */
export function enforceRateLimit(limiter: RateLimiter, req: Request, scope = ""): Response | null {
  const r = limiter.check(`${scope}:${clientKey(req)}`);
  if (r.ok) return null;
  return Response.json(
    { error: "Too many requests. Please wait and try again." },
    { status: 429, headers: { "Retry-After": String(r.retryAfterSec), "Cache-Control": "no-store" } },
  );
}

/** Shared limiters for API routes. Other sessions can import these. */
export const apiLimiter = createRateLimiter({ limit: 30, windowMs: 60_000 });
export const heavyLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 }); // AI / extraction routes
export const accountLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });
