# Offer Lens

**An AI agent that helps a startup founder understand an investor's offer, and decide what to do about it, before signing.**

Type what you know, paste the term sheet, or attach a file. Offer Lens finds the key terms, shows the words each one came from, gives a clear opinion, and calculates what the founder really receives at different sale prices. The founder approves the terms and the asks at two checkpoints. The app sends nothing to anyone.

Built by **Team Pravak** for the HETIC *AI Agents for Founders Challenge* 2026. The task it speeds up: **"Evaluate an investor term sheet and decide how to respond."**

![Offer Lens explains why a $10M offer should not be signed as written](docs/screenshot.png)

- **Live app (no sign-in needed):** https://offer-lens-one.vercel.app
- **Demo video:** link coming with the Devpost submission

> Decision support, not legal or financial advice. Use made-up or non-confidential documents. Free AI tiers may use submitted text to improve their products.

## Why a bigger valuation can be a worse deal

Two investors each offer $2M. One values the company at $10M, with a 2x participating preference. The other values it at $8M, with a plain 1x preference. With a 10% option pool, the $8M offer pays the founder **more in every sale below $88M**. Most founders read the headline number and miss the clause. Offer Lens makes the difference visible in minutes.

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

1. Open the [live app](https://offer-lens-one.vercel.app). Do not sign in.
2. Type `Kestrel Ventures offers $2M at $10M pre-money, 2x participating with no cap, 10% option pool`. Or, with one click on the home page, choose **Try a sample: risky offer** or **Try a sample: fair offer**, or attach a file from [test-files/](test-files/).
3. **Checkpoint 1:** check each term against its quote. Edit one if you like, then approve.
4. Read the opinion and the payout chart. Click **Show formula**.
5. Ask `Should I take this investor?`
6. **Checkpoint 2:** rank your priorities, accept or drop each ask, then approve.
7. Read the brief and download the files. The calendar file needs an expiry date, which the sample has.

[test-files/ANSWER-KEY.md](test-files/ANSWER-KEY.md) lists the right answer for every test file.

If the free AI quota is used up, the sample button shows a clearly labeled **saved result** instead. The checkpoints and the math still run for real.

## Quick start (local)

Requirements: Node.js 22 or newer (Node 24 is fine) and npm.

```bash
git clone https://github.com/Shaswat1110/offer-lens.git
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
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project settings | Server only. Used to delete an account. Never sent to the browser |
| `CRON_SECRET` | Any long random text you make up | Optional. Protects the daily keep-alive request |

Without the Supabase variables the app still works in guest mode. See [docs/SETUP_SUPABASE.md](docs/SETUP_SUPABASE.md) for the database setup.

### Scripts

```bash
npm test                                   # unit tests (payout math, files, chat, flow)
npm run lint
npx tsc --noEmit                           # type check
npm run test:chat                          # 40 chatbot cases, incl. attacks (needs keys)
npm run scan:secrets                       # scan files and git history for keys
npm run test:rls                           # database access rules, two users (needs Supabase keys)
node scripts/simulate-founder.ts           # 5 term sheets through /api/extract (app must be running)
node scripts/stress-extract.ts --base http://localhost:3000 --delay 11000   # 36 generated term sheets
node scripts/check-compliance.ts           # check the repo against the challenge rules
```

## Deploy to Vercel (free)

Import the repository in Vercel on the free Hobby plan, add the environment variables above, and deploy. Step by step: [docs/DEPLOY.md](docs/DEPLOY.md).

## Project structure

```
app/             Pages and API routes (/api/extract, /api/chat)
components/      Chat, checkpoint cards, opinion, charts, landing page
lib/flow/        The fixed step order. The AI cannot change it
lib/chat/        Reads typed offers, names what is missing
lib/payout/      Payout math, comparison, negotiation ranking
lib/verdict.ts   The rules behind the opinion
lib/extract.ts   AI extraction, with a quote needed for every value
lib/llm.ts       Gemini first, Groq as backup
lib/norms.ts     Market-norm table with sources
data/            Invented sample offers and their saved results
supabase/        Database setup with row-level security
test-files/      Files and an answer key for testing by hand
tests/, scripts/ Automated tests and measurement scripts
docs/            Challenge documents
```

## Documentation for the challenge

| Required item | File |
|---|---|
| Architecture diagram | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), image: [docs/architecture.png](docs/architecture.png) |
| AI Disclosure Statement | [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md) |
| Time-Saved Report | [docs/TIME_SAVED.md](docs/TIME_SAVED.md) |
| Human Judgment section | [docs/HUMAN_JUDGMENT.md](docs/HUMAN_JUDGMENT.md) |
| Responsible AI section | [docs/RESPONSIBLE_AI.md](docs/RESPONSIBLE_AI.md) |
| Test results from synthetic term sheets | [docs/SIMULATION_RESULTS.md](docs/SIMULATION_RESULTS.md) |

## Libraries and tools declared

Open-source libraries (exact versions in `package.json`): Next.js, React, Tailwind CSS, Recharts, Zod, Supabase client, pdf.js, mammoth, read-excel-file, Vitest, TypeScript and ESLint.

Runtime AI: Gemini free API and Groq free tier only. No paid model is used at runtime. Build tools (Claude Code and others) are declared in the AI Disclosure Statement. The project was started fresh during the challenge period. The sample term sheets are invented. The market-norm table cites public documents (NVCA model documents, YC SAFE).

## Limitations (honest list)

- **One funding round, one investor class.** The payout waterfall is simplified. It does not model several rounds, multiple preferred series, or debt.
- **Extraction can be wrong.** That is why Checkpoint 1 exists. Always check the quoted clause.
- **Scanned PDFs (images) are not read yet.** Text PDFs only.
- **The AI can misread unusual wording.** The app shows confidence and the quote so the founder can catch it.
- **Free AI tiers have rate limits.** When they run out, a labeled saved result is shown for the sample. Typed offers still work without AI.
- **Market norms are a small hand-written table.** They are a guide, not a survey.
- **Not legal or financial advice.** A lawyer must review any real term sheet.
- **Free tiers may use submitted text to improve their products.** Use made-up or non-confidential documents.

## Team Pravak

| | Studies | Contribution |
|---|---|---|
| **Shaswat Tiwari** ([@Shaswat1110](https://github.com/Shaswat1110)) | B.Tech CSE, Sikkim Manipal Institute of Technology, class of 2028 | Most of the development, design, planning and tech stack |
| **Acheev Dhakar** ([@Acheev-D](https://github.com/Acheev-D)) | CSE, VIT Bhopal, class of 2029 | The original idea, testing, debugging, design, planning and tech stack |

We built this with Claude Code as an AI coding tool. See the [AI Disclosure Statement](docs/AI_DISCLOSURE.md).

## License

MIT. See [LICENSE](LICENSE).
