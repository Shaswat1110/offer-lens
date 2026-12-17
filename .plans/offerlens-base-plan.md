# Offer Lens: build plan for Claude Code

Hackathon: HETIC "AI Agents for Founders Challenge" (Devpost).
**Hard deadline: Dec 18, 2026, 5:00 PM Paris time = 9:30 PM IST.** Internal target: submit by 7:00 PM IST. Team of 2 to 4, all enrolled in higher education.

Read this whole file first. Follow the Rules section at every step. Ask me before changing scope.

---

## 1. One-line product

**Offer Lens** is a web app that helps an early-stage founder evaluate an investor's term sheet: it extracts terms with quoted clauses, calculates what the offer is actually worth to the founder, compares it with past offers, researches the investor with sources, and recommends what to fight for and where to settle. The founder approves every important step.

The single automated business task: **"Evaluate an investor term sheet and decide how to respond."**

## 2. Rules (from the hackathon, never violate)

1. **The agent must run only on free models.** Use free API tiers (Gemini free key from Google AI Studio as primary, Groq free tier as fallback) or open-weight models. No paid API plans, no billing enabled on any key, no premium subscriptions at runtime.
2. **At least one human checkpoint** where the founder reviews, edits or approves before any decision or external action. We have two (see section 5).
3. **Show reasoning and sources.** Every number shows its formula; every extracted term shows the quoted clause; every research claim has a source link. If no source is found, say "not found". Never guess.
4. **No secrets** in the repo, video or exports. Keys go in environment variables. Add `.env*` to `.gitignore` and ship `.env.example`.
5. **AI-assisted building must be declared.** Keep `docs/AI_DISCLOSURE.md` updated as we go (see section 10).
6. **Project must be created during the challenge period.** Start fresh. Declare any library, template or open-source component we use.
7. **Use synthetic or public data only.** No real third-party personal data. Demo term sheets are invented.
8. Judges must be able to test it **for free, with no sign-in**.

## 3. Judging criteria (optimize for these)

| Criterion | Weight | How we score |
|---|---|---|
| Business value and time saved | 25% | Time-Saved Report with measured before/after |
| Human judgment by design | 20% | Two explicit checkpoints, founder decides every flagged item |
| Agent design and reliability | 20% | Deterministic math in code, structured extraction, test harness |
| Frugality and accessibility | 15% | Free models, small token use, free hosting, no sign-in |
| User experience | 10% | ChatGPT-style home, short answers by default |
| Documentation and responsible AI | 10% | README, architecture diagram, disclosure, limitations |

## 4. Stack

- **Next.js (App Router, TypeScript) + Tailwind**, deployed on **Vercel (free)**.
- **Supabase (free tier):** Postgres + auth, used only for optional sign-in and saved history.
- **LLM:** Gemini free API (primary), Groq free API (fallback) behind a single `lib/llm.ts` wrapper with retry, timeout and fallback. Use structured JSON output with schema validation (zod).
- **Search for investor research:** Tavily free tier (check current limits before depending on it). Wrapper in `lib/search.ts`. Research must degrade gracefully if search is unavailable.
- **Math:** pure TypeScript in `lib/payout/`, fully unit-tested (Vitest). **The LLM never does arithmetic.**
- **Charts:** Recharts.
- **Exports:** `.ics` file (calendar), PDF or markdown (negotiation brief).

Check current free-tier rate limits for each service before building around them. Keep token use low: short prompts, structured outputs, cache research results.

## 5. Core user flow

```
Home chat box (no login)
   |
   v
Upload / paste term sheet   (or click "Try sample term sheet")
   |
   v
[AI] Extract terms to JSON, each field with quoted source clause + confidence
   |
   v
=== CHECKPOINT 1: founder confirms or edits extracted terms ===
   |
   v
[Code] Payout waterfall across exit values, flags vs market norms
   |
   v
[Code] If history exists: compare with past offers
   |
   v
[AI + search] Investor research with sources (concise)
   |
   v
[Code] Negotiation analysis: what to fight for, where to settle
   |
   v
[AI] Plain-language explanation, short by default, "Expand" per section
   |
   v
=== CHECKPOINT 2: founder sets priorities, accepts/edits asks ===
   |
   v
[AI] Negotiation brief + lawyer question list + .ics expiry reminders (exports only, nothing is sent automatically)
```

The agent never sends an email, books a calendar entry or contacts anyone. It only produces drafts and files for the founder.

## 6. Features by priority

### Tier 1 (must ship, build first)
1. **Term extraction** to structured JSON with quoted clause and confidence per field.
2. **Checkpoint 1 UI:** editable table of extracted terms, low-confidence fields highlighted, clause quote shown beside each field.
3. **Payout calculator** with chart (founder payout vs exit value) and "show your work" panel.
4. **Home chat + guest mode** with sample term sheets and preference chips.
5. **Offer history and decision log** (browser localStorage for guests; Supabase when signed in).

### Tier 2 (differentiators, build second)
6. **Negotiation analysis:** sensitivity ranking ("what's worth fighting for") and walk-away solver ("where to settle").
7. **Compare with past offers** using the history store.
8. **Investor research** with sources, concise 5-line summary plus chat follow-up.
9. **Market-norm flags:** each term labeled standard / aggressive / unusual against a small hand-written reference table (cite where each norm comes from, e.g. YC SAFE, NVCA model docs).
10. **Checkpoint 2 + negotiation brief + lawyer question list + .ics export.**

### Tier 3 (only if time remains)
11. What-if sliders for terms.
12. Future dilution preview (Series A).
13. Offer expiry banner.

**Cut order if behind schedule:** Tier 3, then investor research, then market-norm flags. Never cut the payout calculator, the checkpoints, or sources.

## 7. Payout math spec (`lib/payout/`)

Inputs per offer: `investment`, `preMoneyValuation` (or post-money), `optionPoolPct` (and whether it is in the pre-money), `liquidationPrefMultiple` (1x, 2x...), `participation` (`none` | `full` | `capped` with `capMultiple`), `antiDilution` (`none` | `broad` | `narrow` | `full-ratchet`), `boardSeats`, `vetoRights[]`, `dividends`, `expiryDate`.

Single priced round, one investor class (keep it simple; state this as a limitation).

- Investor ownership as-converted = `investment / postMoney`.
- **Non-participating:** investor receives `max(pref, ownership * exit)`.
- **Full participating:** investor receives `pref + ownership * (exit - pref)`.
- **Capped participating:** as above but total capped at `capMultiple * investment`; investor converts if as-converted value is higher.
- Exit below the preference: investor takes all up to the preference (cap at exit).
- Founder payout = founder fraction of the common proceeds (after the pool is treated per our assumption; document the assumption).
- Output: payout table at exit values (e.g. 0.5x, 1x, 2x, 5x, 10x of post-money) and the **crossover exit** where two offers' founder payouts are equal.
- Unit tests: hand-computed cases for each participation type, edge cases (exit below pref, exit at cap), and a regression test for "higher valuation but worse deal" using the sample offers.

### Negotiation solver
- **Sensitivity:** for each negotiable term, change it one step toward the founder (e.g. 2x to 1x, participating to non-participating) and record the change in founder payout at the user's expected exit values. Rank by impact.
- **Walk-away line:** founder picks a target (e.g. "match my best other offer at exit X", or "at least Y"). Solve for the least change to each term that meets it. Output: "must-have", "nice-to-have", "can give up".
- Founder profile inputs used for leverage (not for judging project quality): number of competing offers (from history), runway in months, traction level, and priority ranking (control / downside protection / upside).

## 8. Investor research module (Tier 2)

- Research the **investor**, not the founder's own startup. (The offer comes from an investor.)
- Questions: track record and notable investments, typical check size vs this offer, how long they have been investing, reputation with founders, any red flags found.
- Pipeline: search (3 to 5 queries) -> fetch top results -> LLM summarizes **only** from fetched text -> every claim carries a source URL.
- Output: 5-line verdict plus "Expand" and a chat box. If nothing is found for a claim, show "not found" instead of inventing.
- Do **not** build: legal compliance checks, or "how many founders rejected this investor" (not public information).
- Cache results per investor name to save free-tier quota.

## 9. UX requirements

- **Home page is a chat box** like ChatGPT. No sign-in required to analyze. Offer sign-in only after the first analysis: "Save my offers".
- **Preference chips** (skippable, remembered): length (short / detailed), tone (plain / formal). Default: short.
- Every AI section: short by default, "Expand" for details, "Show sources" / "Show formula".
- Pages: Chat, Offer workspace, Compare, Negotiate, Investor research, History, About (privacy + limitations).
- Clear banner: "Decision support, not legal advice. Use made-up or non-confidential documents."
- Loading and error states for every model call; if the primary model is rate-limited, fall back and tell the user.
- Mobile-friendly and accessible (labels, contrast, keyboard).

## 10. Privacy and responsible AI

- Strip names and emails from text before sending to any model where possible.
- Guest data stays in the browser. Signed-in data is stored per user (Supabase row-level security).
- "Delete my data" button.
- Note in the UI and docs that free API tiers may use submitted data for product improvement. Tell users not to paste real confidential documents.
- Document: data used, limitations (single round, simplified waterfall, extraction errors, search may miss or mis-rank sources), bias and failure cases, and why a human decides.

## 11. Testing

- **Unit tests** for all payout and solver functions.
- **Founder simulator test script** (`scripts/simulate-founder.ts`): runs synthetic term sheets with planted clauses (2x participating preference, full ratchet, board control, veto rights) through the pipeline and scores extraction accuracy and flag recall. Save the results table for the docs.
- **Prompt-injection check:** a sample term sheet containing "ignore previous instructions" text must not change behavior.
- Manual end-to-end run of the demo script before recording the video.

## 12. Repo structure

```
/app                Next.js routes and pages
/components         UI (chat, terms table, charts, checkpoint panels)
/lib/llm.ts         Gemini + Groq wrapper, retries, fallback
/lib/search.ts      Tavily wrapper
/lib/extract.ts     term extraction + zod schemas
/lib/payout/        waterfall, compare, solver (+ tests)
/lib/research.ts    investor research pipeline
/lib/norms.ts       market-norm reference table with citations
/data/samples/      synthetic term sheets
/docs               ARCHITECTURE.md, AI_DISCLOSURE.md, TIME_SAVED.md, HUMAN_JUDGMENT.md, RESPONSIBLE_AI.md
/scripts            simulate-founder.ts
README.md           install, env vars, run, deploy, demo script
.env.example
```

## 13. Deliverables checklist (Devpost)

- [ ] Project page in English
- [ ] Demo video, 3 minutes max, YouTube or Vimeo, **showing a full run including both checkpoints**
- [ ] Free way for judges to test: deployed link (no sign-in) and sample term sheet button
- [ ] Public GitHub repo with install instructions in README
- [ ] Architecture diagram (`docs/ARCHITECTURE.md`, Mermaid, plus exported image)
- [ ] **AI Disclosure Statement:** every model, provider and tool, its role, plan used (free tier or open-weight), estimated tokens/calls per run. Build tools to declare: Claude Code, ChatGPT Plus, Gemini Pro. Runtime: Gemini free API, Groq free tier, Tavily free tier.
- [ ] **Time-Saved Report:** task before and after, with measured or reasonably estimated times
- [ ] **Human Judgment section:** what the agent does, what the human decides, why
- [ ] **Responsible AI section:** data, privacy, limitations, bias, failure cases
- [ ] Verify: no keys in the repo or git history, no paid API in use

## 14. Schedule (IST)

| Time | Work |
|---|---|
| Today 5 PM to 6 PM | Repo, Next.js setup, sample term sheets, payout math and tests, Devpost registration with teammate |
| Today 6 PM to midnight | LLM wrapper, extraction, Checkpoint 1 UI, chart, home chat, guest mode, history |
| Tomorrow 8 AM to 1 PM | Negotiation solver, compare with history, investor research, Checkpoint 2, exports |
| Tomorrow 1 PM to 4 PM | Deploy, simulator tests, bug fixes, polish |
| Tomorrow 4 PM to 6 PM | Docs, architecture diagram, record video |
| Tomorrow by 7 PM | **Submit on Devpost** (buffer of 2.5 hours before the 9:30 PM deadline) |

## 15. Working agreement with Claude Code

- Build tier by tier and keep `main` deployable.
- After each tier, run tests and tell me what works and what doesn't.
- Update `docs/AI_DISCLOSURE.md` whenever a model or tool is added.
- Never commit secrets. Never enable billing. Never use a paid model at runtime.
- If a free-tier limit blocks a feature, tell me and propose a cheaper design; do not work around it with paid services.
- Prefer a smaller feature that works and is tested over a larger one that is flaky.
