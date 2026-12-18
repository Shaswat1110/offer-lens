<div align="center">

# Offer Lens

### Read the term sheet. See the real deal.

A free AI agent that helps a startup founder understand an investor's offer, and decide what to do about it, **before signing**.

**[Try it live](https://offer-lens-one.vercel.app)** (free, no sign-in) · **[Watch the demo](https://youtu.be/rCJ0NguPF14)** (2 min) · **[Test it in 1 minute](#try-it-in-1-minute)** · **[How it meets each criterion](#how-it-meets-the-judging-criteria)**

Built by **Team Pravak** for the HETIC *AI Agents for Founders Challenge* 2026

</div>

![Offer Lens explains why a $10M offer should not be signed as written](docs/screenshot.png)

## The problem

Two investors each offer a founder $2M.

| | Offer A | Offer B |
|---|---|---|
| Valuation (pre-money) | **$10M** | $8M |
| Liquidation preference | 2x, participating | 1x, non-participating |
| Option pool | 10% | 10% |

Most founders pick A, because $10M is the bigger number. But in **every sale below $88M, offer B pays the founder more.** The reason is one clause in the small print. Checking it by hand means hours of legal reading and a spreadsheet that is easy to get wrong.

## What Offer Lens does

1. **Takes the offer any way you have it.** Type what you know ("they offer $2M at $8M pre-money"), paste the text, or attach a PDF, Word or Excel file. It names what is missing and asks for it.
2. **Stops at Checkpoint 1.** You confirm every term next to the exact words it came from. Nothing is calculated before you approve.
3. **Gives a clear opinion.** *Looks fair*, *Negotiate first* or *Not as written*, with the reasons, the cost in dollars, and what to ask for.
4. **Shows what you really receive** at different sale prices, with the formula behind every number, and compares the offer with your others.
5. **Stops at Checkpoint 2.** You set your priorities and choose which asks to keep.
6. **Prepares your files:** a negotiation brief, questions for your lawyer, and a calendar reminder if the offer has an expiry date. It sends nothing to anyone.

| Checkpoint 1: your words next to every term | The payout, calculated by code |
|---|---|
| ![Checkpoint 1 card with quotes](docs/checkpoint-1.png) | ![Payout chart](docs/payout.png) |

## Demo video

**[Watch it on YouTube](https://youtu.be/rCJ0NguPF14)** (2:13). It shows one full run on the live site, with both checkpoints. Voiceover by **Shaswat Tiwari**.

## Try it in 1 minute

1. Open **https://offer-lens-one.vercel.app**. No sign-in is needed.
2. Click **Try a sample: risky offer**. Or type: `Kestrel Ventures offers $2M at $10M pre-money, 2x participating with no cap, 10% option pool`
3. At **Checkpoint 1**, check a term against its quote, then approve.
4. Read the opinion and the chart. Click **Show formula**.
5. Ask: `Should I take this investor?`
6. At **Checkpoint 2**, rank your priorities, decide on each ask, then approve. Your brief opens.

Then click **Try a sample: fair offer** and see how the answer changes. To test with files, use [test-files/](test-files/). The [answer key](test-files/ANSWER-KEY.md) lists what to expect.

## How it works

**The AI reads. Code calculates. The founder decides.** The order of the steps is fixed in code, so the AI cannot skip a checkpoint.

| Step | Who does it |
|---|---|
| 1. Read the offer | 🟡 AI for documents, 🔵 code for clearly typed offers |
| 2. **Checkpoint 1:** confirm the terms | 🟢 **The founder** |
| 3. Opinion | 🔵 Code, with fixed rules |
| 4. Payout and comparison | 🔵 Code, with the formula shown |
| 5. **Checkpoint 2:** choose priorities and asks | 🟢 **The founder** |
| 6. Brief, lawyer questions, reminder | 🔵 Code |

The founder can also ask the AI questions at any step. Its answers never change a term or skip a step. Full diagram: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## How it meets the judging criteria

| Criterion | What we built | Proof |
|---|---|---|
| **Business value and time saved** (25%) | One clear task: evaluate a term sheet and decide how to respond. We **estimate** that 3 to 6 hours of work become 11 to 18 minutes | [Time-Saved Report](docs/TIME_SAVED.md). Machine time is measured, human time is an estimate, and the report says which is which |
| **Human judgment by design** (20%) | Two checkpoints that really stop the agent, quotes to check against, and a log of every decision. The app gives an opinion, but the founder chooses | [Human Judgment](docs/HUMAN_JUDGMENT.md) |
| **Agent design and reliability** (20%) | A fixed pipeline, math outside the AI, and a backup model. A value with no real quote behind it is removed or flagged | [Test results](docs/SIMULATION_RESULTS.md), [Architecture](docs/ARCHITECTURE.md) |
| **Frugality and accessibility** (15%) | Free AI tiers only. About 1,500 tokens to read an offer. Clearly typed offers need no AI at all | [AI Disclosure](docs/AI_DISCLOSURE.md) |
| **User experience** (10%) | Works like a chat, in plain English. "I don't know" is a valid answer for optional terms. No sign-in, and it works on a phone | [Live app](https://offer-lens-one.vercel.app) |
| **Documentation and responsible AI** (10%) | Known limits, risks and data use are written down | [Responsible AI](docs/RESPONSIBLE_AI.md) |

## Does it really work?

| Test | Result |
|---|---|
| Automated tests (math, chat, files, steps) | **283 of 283** pass |
| Reading 14 generated texts on the live site, with free AI | **164 of 165** terms as expected |
| Hidden instructions inside an offer ("ignore your rules...") | **3 of 3** resisted |
| Chat questions, including attacks and off-topic requests | **40 of 40** in the latest run (39 in the first) |
| The same kind of offer typed in different words, read by code only | **640 of 640** |

These are our own tests on invented offers. They are small, and real documents are messier. Details and the one miss: [docs/SIMULATION_RESULTS.md](docs/SIMULATION_RESULTS.md).

## What it cannot do

- It models **one funding round and one investor class**. It does not model several rounds, debt, or the later effect of anti-dilution and dividends.
- **The AI can misread a clause.** That is why Checkpoint 1 exists.
- It judges **the terms, not the investor** as a person, and not whether the valuation fits the market.
- It cannot read **scanned or photographed** documents yet.
- It is **not legal or financial advice**. A lawyer must review any real term sheet.
- Free AI tiers may use submitted text to improve their products, so **use made-up or non-confidential documents**.

## Team Pravak

| | Studies | Contribution |
|---|---|---|
| **Shaswat Tiwari** ([@Shaswat1110](https://github.com/Shaswat1110)) | B.Tech CSE, Sikkim Manipal Institute of Technology, class of 2028 | Most of the development, design, planning, tech stack and the demo video voiceover |
| **Acheev Dhakar** ([@Acheev-D](https://github.com/Acheev-D)) | CSE, VIT Bhopal, class of 2029 | The original idea, testing, debugging, design, planning and tech stack |

We built this with Claude Code as an AI coding tool. The app itself runs only on free AI models. Everything we used is in the [AI Disclosure Statement](docs/AI_DISCLOSURE.md).

---

## Run it yourself

You need Node.js 22 or newer.

```bash
git clone https://github.com/Shaswat1110/offer-lens.git
cd offer-lens
npm install
cp .env.example .env.local     # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev                    # then open http://localhost:3000
```

Add your free keys to `.env.local` before you start (see below).

<details>
<summary><b>Environment variables</b></summary>

All keys are free. **Do not turn on billing for any of them**, and never commit `.env.local`.

| Variable | Where to get it | Needed for |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio (free key) | Main model: reads offers and answers questions |
| `GROQ_API_KEY` | Groq console (free tier) | Backup model |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project settings | Optional sign-in and saved offers |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project settings | Optional sign-in and saved offers |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project settings | Server only. Deletes an account on request. Never sent to the browser |
| `CRON_SECRET` | Any long random text | Optional. Protects the daily keep-alive request |

Without Supabase, the app runs in guest mode and keeps offers in the browser. Setup: [docs/SETUP_SUPABASE.md](docs/SETUP_SUPABASE.md). Free hosting on Vercel: [docs/DEPLOY.md](docs/DEPLOY.md).

</details>

<details>
<summary><b>Tests and checks</b></summary>

```bash
npm test                     # automated tests
npm run lint
npx tsc --noEmit             # type check
npm run test:chat            # 40 chat cases, including attacks (needs keys)
npm run scan:secrets         # looks for keys in files and git history
npm run test:rls             # database access rules with two users (needs Supabase keys)
node scripts/simulate-founder.ts                                            # 5 offers (app must be running)
node scripts/stress-extract.ts --base http://localhost:3000 --delay 11000   # 36 generated offers
```

</details>

<details>
<summary><b>Project structure</b></summary>

```
app/             Pages and API routes (/api/extract, /api/chat)
components/      Chat, checkpoint cards, opinion, charts, landing page
lib/flow/        The fixed step order. The AI cannot change it
lib/chat/        Reads typed offers, names what is missing
lib/payout/      Payout math, comparison, ranking of asks
lib/verdict.ts   The rules behind the opinion
lib/extract.ts   AI extraction, checked against the document
lib/llm.ts       Gemini first, Groq as backup
lib/norms.ts     Market-norm table with sources
data/            Invented sample offers and their saved results
supabase/        Database setup with row-level security
test-files/      Files and an answer key for testing by hand
tests/, scripts/ Automated tests and measurement scripts
docs/            Challenge documents
```

</details>

<details>
<summary><b>Libraries and sources</b></summary>

Open-source libraries (exact versions in `package.json`): Next.js, React, Tailwind CSS, Recharts, Zod, Supabase client, pdf.js, mammoth, read-excel-file, Vitest, TypeScript and ESLint.

The project was started during the challenge period. All sample offers are invented. The market-norm table cites public documents (NVCA model term sheet, Y Combinator SAFE). Calling a term "aggressive" is our own judgement, and the app says so.

</details>

## License

MIT. See [LICENSE](LICENSE).
