/**
 * Compliance check against the Devpost submission list.
 *
 * Run:  node scripts/check-compliance.ts
 * Exit code 0 = all required checks pass. Exit code 1 = at least one FAIL.
 *
 * It checks files only. It cannot check things that happen on Devpost
 * (video link, teammate joined, "Submitted" status). Those are in
 * docs/SUBMISSION_CHECKLIST.md.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

type Status = "PASS" | "FAIL" | "WARN";
type Row = { check: string; status: Status; detail: string };

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rows: Row[] = [];

function add(check: string, status: Status, detail: string): void {
  rows.push({ check, status, detail });
}

function read(path: string): string {
  return readFileSync(join(root, path), "utf8");
}

// 1. Required documents ------------------------------------------------------
const requiredDocs: [string, string][] = [
  ["README.md", "Install steps, env vars, how judges test"],
  ["docs/ARCHITECTURE.md", "Architecture diagram (Mermaid)"],
  ["docs/architecture.png", "Architecture diagram image"],
  ["docs/AI_DISCLOSURE.md", "AI Disclosure Statement"],
  ["docs/TIME_SAVED.md", "Time-Saved Report"],
  ["docs/HUMAN_JUDGMENT.md", "Human Judgment section"],
  ["docs/RESPONSIBLE_AI.md", "Responsible AI section"],
  ["docs/DEVPOST.md", "Project page text"],
  ["docs/VIDEO_SCRIPT.md", "3-minute video script"],
  ["docs/SUBMISSION_CHECKLIST.md", "Submission checklist"],
];
for (const [file, what] of requiredDocs) {
  const path = join(root, file);
  if (!existsSync(path)) add(`Doc: ${file}`, "FAIL", `Missing (${what})`);
  else if (statSync(path).size < 200) add(`Doc: ${file}`, "FAIL", "File exists but is almost empty");
  else add(`Doc: ${file}`, "PASS", what);
}

// 2. .env.example and .gitignore --------------------------------------------
if (!existsSync(join(root, ".env.example"))) {
  add(".env.example present", "FAIL", "Missing");
} else {
  const filled = read(".env.example")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=.+/.test(l.trim()) && !l.trim().startsWith("#"));
  add(
    ".env.example has no real values",
    filled.length === 0 ? "PASS" : "FAIL",
    filled.length === 0 ? "All keys are blank" : `Lines with values: ${filled.map((l) => l.split("=")[0]).join(", ")}`,
  );
}
const gi = existsSync(join(root, ".gitignore")) ? read(".gitignore") : "";
add(".gitignore ignores .env files", /^\.env/m.test(gi) ? "PASS" : "FAIL", /^\.env/m.test(gi) ? ".env* rule found" : "Add `.env*` and `!.env.example`");

// 3. No paid-provider SDKs ---------------------------------------------------
const paidSdks = [
  "openai",
  "@anthropic-ai/sdk",
  "@ai-sdk/openai",
  "@ai-sdk/anthropic",
  "@ai-sdk/azure",
  "@ai-sdk/cohere",
  "@ai-sdk/mistral",
  "cohere-ai",
  "@mistralai/mistralai",
  "@azure/openai",
  "@aws-sdk/client-bedrock-runtime",
  "replicate",
  "stripe",
];
if (existsSync(join(root, "package.json"))) {
  const pkg = JSON.parse(read("package.json")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
  const all = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const hits = paidSdks.filter((n) => n in all);
  add("No paid-provider SDKs in package.json", hits.length === 0 ? "PASS" : "FAIL", hits.length === 0 ? "None of the known paid SDKs found" : `Found: ${hits.join(", ")}`);
} else {
  add("No paid-provider SDKs in package.json", "FAIL", "package.json missing");
}

// 4. No key patterns in files ------------------------------------------------
// Patterns are built from parts so this file does not match itself.
const keyPatterns: [string, RegExp][] = [
  ["Google API key", new RegExp("AI" + "za[0-9A-Za-z_-]{35}")],
  ["Groq key", new RegExp("gs" + "k_[A-Za-z0-9]{20,}")],
  ["OpenAI-style key", new RegExp("sk" + "-[A-Za-z0-9_-]{20,}")],
  ["Anthropic key", new RegExp("sk-ant" + "-[A-Za-z0-9_-]{20,}")],
  ["Supabase secret key", new RegExp("sb_" + "secret_[A-Za-z0-9_-]{10,}")],
  ["JWT (Supabase service role)", new RegExp("eyJ" + "[A-Za-z0-9_-]{15,}\\.eyJ[A-Za-z0-9_-]{15,}\\.[A-Za-z0-9_-]{10,}")],
  ["Private key block", new RegExp("-----BEGIN " + "(RSA |EC |OPENSSH )?PRIVATE KEY-----")],
  ["Tavily key", new RegExp("tv" + "ly-[A-Za-z0-9]{20,}")],
];
const skipDirs = new Set(["node_modules", ".next", ".git", ".vercel", "coverage", "out", "build", ".claude"]);
const skipExt = new Set([".png", ".jpg", ".jpeg", ".gif", ".ico", ".pdf", ".woff", ".woff2", ".lock"]);

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    if (skipDirs.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (/^\.env(\..+)?$/.test(name) && name !== ".env.example") continue; // git-ignored local secrets: checked separately below
    else if (name === "scan-secrets.test.ts") continue; // contains fake keys on purpose to test the scanner
    else if (!skipExt.has(name.slice(name.lastIndexOf(".")).toLowerCase()) && name !== "package-lock.json" && st.size < 2_000_000) out.push(full);
  }
}
const files: string[] = [];
walk(root, files);
const leaks: string[] = [];
for (const f of files) {
  let text: string;
  try {
    text = readFileSync(f, "utf8");
  } catch {
    continue;
  }
  for (const [name, re] of keyPatterns) if (re.test(text)) leaks.push(`${relative(root, f)} (${name})`);
}
add(`No key patterns in ${files.length} files`, leaks.length === 0 ? "PASS" : "FAIL", leaks.length === 0 ? "No known key formats found" : leaks.join("; "));

// Real .env files on disk are fine if ignored, but flag them so nobody commits one.
const envFiles = readdirSync(root).filter((n) => /^\.env(\..+)?$/.test(n) && n !== ".env.example");
add(
  "No .env files other than .env.example in the folder",
  envFiles.length === 0 ? "PASS" : "WARN",
  envFiles.length === 0 ? "Clean" : `Found ${envFiles.join(", ")}. Fine locally if git-ignored. Never commit them.`,
);

// 5. Content checks inside docs ---------------------------------------------
function docHas(file: string, needle: RegExp, label: string): void {
  if (!existsSync(join(root, file))) return; // already reported as missing
  add(label, needle.test(read(file)) ? "PASS" : "FAIL", file);
}
docHas("docs/ARCHITECTURE.md", /```mermaid/, "ARCHITECTURE.md contains a Mermaid diagram");
docHas("docs/RESPONSIBLE_AI.md", /not legal advice/i, "Responsible AI states it is not legal advice");
docHas("docs/RESPONSIBLE_AI.md", /free (ai |api )?(api )?tiers?.{0,40}may/i, "Responsible AI warns that free tiers may use inputs");
docHas("docs/HUMAN_JUDGMENT.md", /checkpoint 1/i, "Human Judgment covers Checkpoint 1");
docHas("docs/HUMAN_JUDGMENT.md", /checkpoint 2/i, "Human Judgment covers Checkpoint 2");
docHas("README.md", /install/i, "README has install steps");
docHas("README.md", /no sign-in|without signing in|no login/i, "README says judges can test with no sign-in");

// Placeholder reminder: not a failure, but must be visible before submitting.
if (existsSync(join(root, "docs/TIME_SAVED.md"))) {
  const n = (read("docs/TIME_SAVED.md").match(/TODO-MEASURE/g) ?? []).length;
  add("Time-Saved measurements filled in", n === 0 ? "PASS" : "WARN", n === 0 ? "No TODO-MEASURE placeholders" : `${n} TODO-MEASURE placeholders still open`);
}
if (existsSync(join(root, "docs/SIMULATION_RESULTS.md"))) {
  const pending = /no live run yet/i.test(read("docs/SIMULATION_RESULTS.md"));
  add("Simulation results from a live run", pending ? "WARN" : "PASS", pending ? "Still placeholders. Run scripts/simulate-founder.ts." : "Real results present");
}

// Report ---------------------------------------------------------------------
const wCheck = Math.max(...rows.map((r) => r.check.length), 5);
console.log(`\n${"Check".padEnd(wCheck)}  Status  Detail`);
console.log(`${"-".repeat(wCheck)}  ------  ------`);
for (const r of rows) console.log(`${r.check.padEnd(wCheck)}  ${r.status.padEnd(6)}  ${r.detail}`);

const fails = rows.filter((r) => r.status === "FAIL").length;
const warns = rows.filter((r) => r.status === "WARN").length;
console.log(`\n${rows.length - fails - warns} passed, ${warns} warnings, ${fails} failed.`);
process.exitCode = fails > 0 ? 1 : 0;
