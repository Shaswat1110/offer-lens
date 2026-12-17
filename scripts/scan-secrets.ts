// Scans tracked files and git history for key-like strings. Run: npm run scan:secrets
// Exit code 1 when something is found. Prints file + line, never the full secret.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export const PATTERNS: { name: string; re: RegExp }[] = [
  { name: "Google API key", re: /AIza[0-9A-Za-z_-]{35}/ },
  { name: "Groq key", re: /gsk_[0-9A-Za-z]{20,}/ },
  { name: "OpenAI/Anthropic-style key", re: /\bsk-(?:ant-)?[0-9A-Za-z_-]{20,}/ },
  { name: "Supabase secret key", re: /\bsb_secret_[0-9A-Za-z_-]{16,}/ },
  { name: "JWT (Supabase anon/service key)", re: /\beyJ[0-9A-Za-z_-]{10,}\.eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/ },
  { name: "Google OAuth client secret", re: /\bGOCSPX-[0-9A-Za-z_-]{20,}/ },
  { name: "AWS access key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub token", re: /\bgh[pousr]_[0-9A-Za-z]{30,}/ },
  { name: "Private key block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  {
    name: "Secret env var with a value",
    re: /\b(?:GEMINI_API_KEY|GROQ_API_KEY|SUPABASE_SERVICE_ROLE_KEY|CRON_SECRET|SUPABASE_JWT_SECRET)\s*[=:]\s*["']?[A-Za-z0-9_./+-]{12,}/,
  },
];

export type Finding = { where: string; line: number; rule: string; preview: string };

export function scanText(where: string, text: string): Finding[] {
  const out: Finding[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const p of PATTERNS) {
      const m = p.re.exec(line);
      if (m) out.push({ where, line: i + 1, rule: p.name, preview: `${m[0].slice(0, 6)}…(${m[0].length} chars)` });
    }
  });
  return out;
}

const git = (args: string[]) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

function main() {
  const findings: Finding[] = [];
  const files = git(["ls-files", "-z"]).split("\0").filter(Boolean);
  for (const f of files) {
    if (/\.(png|jpg|jpeg|gif|ico|webp|pdf|woff2?|lock)$|package-lock\.json$/.test(f) || f.endsWith("scripts/scan-secrets.ts")) continue;
    try {
      findings.push(...scanText(f, readFileSync(f, "utf8")));
    } catch {
      /* unreadable or deleted file */
    }
  }
  // History: every added line in every commit on every branch.
  let history = "";
  try {
    history = git(["log", "--all", "-p", "--no-color", "--unified=0", "--", ".", ":(exclude)package-lock.json", ":(exclude)scripts/scan-secrets.ts"]);
  } catch {
    console.warn("Could not read git history (is this a git repository?).");
  }
  let commit = "";
  let file = "";
  history.split("\n").forEach((line) => {
    if (line.startsWith("commit ")) commit = line.slice(7, 14);
    else if (line.startsWith("+++ b/")) file = line.slice(6);
    else if (line.startsWith("+") && !line.startsWith("+++")) {
      for (const f of scanText(`history ${commit} ${file}`, line.slice(1))) findings.push({ ...f, line: 0 });
    }
  });

  // Also make sure .env files are not tracked.
  for (const f of files) if (/(^|\/)\.env(\..*)?$/.test(f) && !f.endsWith(".env.example")) findings.push({ where: f, line: 0, rule: "env file is tracked", preview: "" });

  if (findings.length === 0) {
    console.log(`scan-secrets: clean (${files.length} files + git history).`);
    return;
  }
  for (const f of findings) console.error(`${f.where}${f.line ? `:${f.line}` : ""}  ${f.rule}  ${f.preview}`);
  console.error(`scan-secrets: ${findings.length} finding(s). Remove them and rotate any real key.`);
  process.exitCode = 1;
}

if (process.argv[1] && /scan-secrets\.ts$/.test(process.argv[1].replace(/\\/g, "/"))) main();
