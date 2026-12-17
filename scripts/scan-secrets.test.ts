import { describe, expect, it } from "vitest";
import { scanText } from "./scan-secrets";

describe("scan-secrets patterns", () => {
  it("flags key-like strings", () => {
    const fake = "AIza" + "A".repeat(35);
    expect(scanText("f", `const k = "${fake}"`)).toHaveLength(1);
    expect(scanText("f", "GROQ_API_KEY=abcdefghijklmnop1234")).toHaveLength(1);
    expect(scanText("f", "-----BEGIN PRIVATE KEY-----")).toHaveLength(1);
  });
  it("ignores empty placeholders", () => {
    expect(scanText(".env.example", "GEMINI_API_KEY=\nNEXT_PUBLIC_SUPABASE_URL=")).toHaveLength(0);
  });
  it("never prints the whole secret", () => {
    const fake = "gsk_" + "b".repeat(30);
    expect(scanText("f", fake)[0].preview).not.toContain(fake);
  });
});
