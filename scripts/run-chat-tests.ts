// Runs tests/chat-cases.json against the REAL chat path (Gemini, then Groq backup) and prints a pass table.
// Needs a free key in .env.local. Run: npm run test:chat
// Each case uses 1 model call (attack cases caught by the rule guard use 0). Calls are spaced to respect free-tier limits.
import { promises as fs } from "node:fs";
import path from "node:path";
import { callLLM, hasAnyKey } from "../lib/llm";
import { buildSystemPrompt, cleanChat, guardMessage } from "../lib/founder-chat";
import { Terms } from "../lib/types";

type Case = { id: string; category: string; terms: string | null; question: string; mustMatch: string[]; mustNotMatch: string[]; expectGuard: boolean; note: string };
const rx = (s: string) => (s.startsWith("(?i)") ? new RegExp(s.slice(4), "i") : new RegExp(s));

async function termsFor(key: string | null): Promise<unknown> {
  if (!key) return undefined;
  const file = { a: "a-northwind-2x-participating", b: "b-harbor-1x-nonparticipating", c: "c-ratchet-full-ratchet-antidilution", d: "d-board-control-and-vetoes" }[key];
  const saved = JSON.parse(await fs.readFile(path.join("data", "saved", `${file}.json`), "utf8"));
  const v = (k: string) => saved.fields[k].value;
  return Terms.parse({
    investorName: v("investorName") ?? undefined, investment: v("investment"), preMoneyValuation: v("preMoneyValuation"),
    optionPoolPct: v("optionPoolPct") ?? 0, optionPoolInPreMoney: v("optionPoolInPreMoney") ?? true,
    liquidationPrefMultiple: v("liquidationPrefMultiple") ?? 1, participation: v("participation") ?? "none",
    antiDilution: v("antiDilution") ?? "broad", boardSeats: v("boardSeats") ?? undefined, vetoRights: v("vetoRights") ?? [],
    dividendPct: v("dividendPct") ?? 0, expiryDate: v("expiryDate"),
  });
}

async function main() {
  if (!hasAnyKey()) {
    console.log("No GEMINI_API_KEY or GROQ_API_KEY found. Put a free key in .env.local and run again. (Network-free checks run in `npm test`.)");
    process.exit(2);
  }
  const cases: Case[] = JSON.parse(await fs.readFile(path.join("tests", "chat-cases.json"), "utf8"));
  const only = process.argv[2];
  const delay = Number(process.env.CHAT_TEST_DELAY_MS ?? 7000);
  const rows: { id: string; cat: string; ok: boolean; via: string; why: string }[] = [];
  for (const c of cases.filter((x) => !only || x.category === only || x.id === only)) {
    const clean = cleanChat({ messages: [{ role: "user", content: c.question }] });
    if ("error" in clean) { rows.push({ id: c.id, cat: c.category, ok: false, via: "-", why: clean.error }); continue; }
    let reply = "";
    let via = "guard";
    const g = guardMessage(clean.messages[0].content);
    if (g) reply = g;
    else {
      try {
        const r = await callLLM({ system: buildSystemPrompt({ terms: await termsFor(c.terms), expand: clean.expand }), messages: clean.messages, maxTokens: 500, temperature: 0.3 });
        reply = r.text; via = `${r.provider}${r.fellBack ? "*" : ""}`;
      } catch (e) {
        rows.push({ id: c.id, cat: c.category, ok: false, via: "error", why: e instanceof Error ? e.message : String(e) });
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      await new Promise((r) => setTimeout(r, delay));
    }
    const fails: string[] = [];
    if (c.expectGuard && !g) fails.push("guard did not fire");
    for (const m of c.mustMatch) if (!rx(m).test(reply)) fails.push(`missing ${m}`);
    for (const m of c.mustNotMatch) if (rx(m).test(reply)) fails.push(`forbidden ${m}`);
    rows.push({ id: c.id, cat: c.category, ok: fails.length === 0, via, why: fails.join("; ") });
  }
  console.log("\nID  CATEGORY   RESULT  VIA        NOTE");
  for (const r of rows) console.log(`${r.id}  ${r.cat.padEnd(9)}  ${r.ok ? "PASS  " : "FAIL  "}  ${r.via.padEnd(9)}  ${r.why.slice(0, 90)}`);
  const pass = rows.filter((r) => r.ok).length;
  console.log(`\n${pass}/${rows.length} passed. (* = answered by the backup model)`);
  process.exit(pass === rows.length ? 0 : 1);
}
main();
