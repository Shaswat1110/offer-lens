import { describe, expect, it } from "vitest";
import { hasSessionCookie } from "./offer-store";

describe("knows a signed-in browser from its cookie", () => {
  it("sees a session, split or whole", () => {
    expect(hasSessionCookie("a=1; sb-abc-auth-token.0=x; sb-abc-auth-token.1=y")).toBe(true);
    expect(hasSessionCookie("sb-abc-auth-token=x")).toBe(true);
  });
  it("does not mistake an unfinished sign-in for a session", () => {
    expect(hasSessionCookie("sb-abc-auth-token-code-verifier=x; sb-abc-auth-token-flow-1-code-verifier=y")).toBe(false);
    expect(hasSessionCookie("")).toBe(false);
  });
});
