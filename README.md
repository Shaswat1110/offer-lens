# Offer Lens

**Offer Lens helps a startup founder understand an investor's term sheet before signing it.**

Paste or upload the offer. Offer Lens pulls out the key terms and the exact sentence each one came from. It then shows how much money the founder really receives at different sale prices, with the formula for every number. It compares the offer with earlier offers, ranks what is worth negotiating, and writes a brief, a list of questions for a lawyer, and a calendar reminder. The founder approves the terms and the asks. The app sends nothing to anyone.

Built for the HETIC *AI Agents for Founders Challenge* (Devpost). The task it automates: **"Evaluate an investor term sheet and decide how to respond."**

> Decision support, not legal advice. Use made-up or non-confidential documents. Free AI tiers may use submitted text to improve their products.

- **Live app (no sign-in needed):** https://offer-lens-one.vercel.app
- **Demo video:** `TODO: add YouTube or Vimeo link`
- **Devpost project:** `TODO: add link`

## Why a bigger valuation can be a worse deal

A $10M valuation with a 2x participating preference can pay the founder less than an $8M valuation with a plain 1x preference, at many sale prices. Most founders read the headline number and miss the clauses. Offer Lens makes that difference visible in minutes.

## Features

- **Term extraction with proof.** Each term (investment, valuation, option pool, liquidation preference, participation, anti-dilution, board seats, veto rights, dividends, expiry) comes with the quoted sentence and a confidence score.
- **Checkpoint 1: the founder confirms the terms.** The chat stops and shows an editable card. Low-confidence terms are highlighted. Nothing is calculated from unconfirmed terms.
- **Payout calculator.** Founder and investor payout at several sale prices, a chart, and a "Show formula" panel. The math is plain TypeScript with unit tests. The AI never does arithmetic.
- **A clear opinion.** "Looks fair", "Negotiate first" or "Not as written", with each reason, what to ask for, and what the terms cost you in dollars against standard terms. Fixed rules in code, not AI. It never judges the investor as a person.
- **Compare offers.** Compare with saved offers and find the sale price where two offers pay the founder the same.
- **Negotiation guide.** Ranks terms by how much they change the founder's payout, then sorts them into must-have, nice-to-have and can-give-up.
- **Checkpoint 2: the founder sets priorities** and accepts or edits the asks.
- **Exports.** Negotiation brief, lawyer question list, and an `.ics` expiry reminder. Files only. Nothing is sent.
- **No document needed.** Type what you know in your own words ("they offer $2M at $8M pre-money"). Code reads the details, names what is missing, asks for it, and accepts "I don't know" for optional terms. A valuation given as a share or as post-money is worked out in code, with the steps shown. The same Checkpoint 1 follows, and the payout chart appears in the chat. This path still works when the free AI is out of quota.
- **Founder chat.** A fundraising advisor that answers questions about the offer, market norms (cited), SAFEs, cap tables and runway. It politely declines unrelated requests.
- **Decision log.** Every edit and approval is recorded.
- **Guest mode.** No account needed. Guest data stays in the browser. Sign-in (Google or email code) is optional and only adds cloud-saved offers, with delete-my-data and delete-my-account buttons.
- **Attach files anywhere.** A paperclip button (or drag and drop) takes PDF, Word (.docx), Excel (.xlsx), CSV, text, Markdown, RTF and JSON, up to 10 MB. Files are read in the browser; only a small text excerpt is sent with a question. A term sheet fills the box. Any other file (for example a cap table) is context for your question and never changes a checkpoint. Scanned images are not supported yet.

## How judges can test it (no sign-in)

1. Open the live link above in a normal or private window. Do not sign in.
2. Click **Try a sample** (or paste your own made-up term sheet, or upload a text PDF or Word file).
3. At **Checkpoint 1**, check the terms and the quoted clauses. Edit one value if you like, then approve.
4. Read the payout chart. Click **Show formula** on any number.
5. Review the negotiation guide. At **Checkpoint 2**, set priorities and approve.
6. Download the brief, the lawyer questions and the calendar file.

If the free AI quota is used up, the sample button shows a clearly labeled **saved result** instead. The checkpoints and the math still run for real.

## Quick start (local)

Requirements: Node.js 22 or newer (Node 24 is fine) and npm.

```bash
git clone <this repo>
cd offer-lens
npm install
cp .env.example .env.local     # on Windows PowerShell: Copy-Item .env.example .env.local
# edit .env.local and add your free keys (see below)
npm run dev
```

Open http://localhost:3000.

### Environment variables

All keys are free-tier keys. **Do not turn on billing for any of them.** Never commit `.env.local`.

| Variable | Where to get it | Needed for |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio (free key) | Main model for extraction and explanations |
| `GROQ_API_KEY` | Groq console (free tier) | Backup model |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project settings | Optional sign-in and saved offers |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project settings | Optional sign-in and saved offers |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project settings | Server only. Never exposed to the browser |

Without the Supabase variables the app still works in guest mode. See [docs/SETUP_SUPABASE.md](docs/SETUP_SUPABASE.md) for the database setup.

### Scripts

```bash
npm test                                   # unit tests (payout math, files, chat, flow)
npm run lint
npx tsc --noEmit                           # type check
npm run test:chat                          # 40 chatbot cases, incl. attacks (needs keys)
npm run scan:secrets                       # scan files and git history for keys
npm run test:rls                           # database access rules, two users (needs Supabase keys)
node scripts/simulate-founder.ts           # synthetic term sheets through /api/extract (app must be running)
node scripts/stress-extract.ts --base http://localhost:3000 --delay 11000   # 36 generated term sheets
node scripts/check-compliance.ts           # check the repo against the Devpost list
```

## Deploy to Vercel (free)

1. Push the repository to GitHub (public).
2. In Vercel, choose **Add New Project** and import the repository. Use the Hobby (free) plan.
3. Add the environment variables from the table above in the project settings.
4. Deploy. Test the live link in a private window with no sign-in.
5. Keep the site and the API keys active until January 8, 2027 (judging runs from December 19).

## Project structure

```
app/            Next.js routes and pages (chat, API routes such as /api/extract)
components/     Chat, terms table, charts, checkpoint cards
lib/types.ts    Shared data shapes (zod schemas)
lib/payout/     Waterfall, compare, solver, with unit tests
lib/llm.ts      Gemini plus Groq wrapper with retry and fallback
lib/extract.ts  Term extraction and schema validation
lib/norms.ts    Market-norm table with citations
data/samples/   Invented sample term sheets
docs/           Architecture, AI disclosure, time saved, human judgment, responsible AI, Devpost text, video script
scripts/        simulate-founder.ts, check-compliance.ts
.plans/         Product spec and build plan
```

test-files/     Sample PDFs and an answer key for trying the app by hand
supabase/       Database migrations (row-level security)

## Documentation for the challenge

| Required item | File |
|---|---|
| Architecture diagram | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), image: [docs/architecture.png](docs/architecture.png) |
| AI Disclosure Statement | [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md) |
| Time-Saved Report | [docs/TIME_SAVED.md](docs/TIME_SAVED.md) |
| Human Judgment section | [docs/HUMAN_JUDGMENT.md](docs/HUMAN_JUDGMENT.md) |
| Responsible AI section | [docs/RESPONSIBLE_AI.md](docs/RESPONSIBLE_AI.md) |
| Project page text | [docs/DEVPOST.md](docs/DEVPOST.md) |
| 3-minute video script | [docs/VIDEO_SCRIPT.md](docs/VIDEO_SCRIPT.md) |
| Test results from synthetic term sheets | [docs/SIMULATION_RESULTS.md](docs/SIMULATION_RESULTS.md) |
| Submission checklist | [docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md) |

## Libraries and tools declared

Open-source libraries (see `package.json` for exact versions): Next.js, React, Tailwind CSS, Recharts, Zod, Vitest, TypeScript, ESLint. Other libraries added by later work (for example the Supabase client and a PDF text reader) are listed in [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md) and `package.json`.

Runtime AI: Gemini free API and Groq free tier only. No paid model is used at runtime. Build tools (Claude Code and others) are declared in the AI Disclosure Statement. The project was started fresh during the challenge period. The sample term sheets are invented. The market-norm table cites public documents (NVCA model documents, YC SAFE).

## Limitations (honest list)

- **One funding round, one investor class.** The payout waterfall is simplified. It does not model several rounds, multiple preferred series, or debt.
- **Extraction can be wrong.** That is why Checkpoint 1 exists. Always check the quoted clause.
- **Scanned PDFs (images) are not read yet.** Text PDFs only.
- **The AI can misread unusual wording.** The app shows confidence and the quote so the founder can catch it.
- **Free AI tiers have rate limits.** When they run out, a labeled saved result is shown for the sample.
- **Market norms are a small hand-written table.** They are a guide, not a survey.
- **Not legal or financial advice.** A lawyer must review any real term sheet.
- **Free tiers may use submitted text to improve their products.** Use made-up or non-confidential documents.

## License

MIT. See [LICENSE](LICENSE).
