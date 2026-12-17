import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders } from "./headers";

describe("security headers", () => {
  it("has the required headers", () => {
    const keys = securityHeaders().map((h) => h.key);
    for (const k of ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options"]) expect(keys).toContain(k);
  });
  it("blocks framing and plugins", () => {
    const csp = buildCsp();
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("default-src 'self'");
  });
});
