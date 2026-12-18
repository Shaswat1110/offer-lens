# Devpost project page (ready to paste)

Fill the `TODO` items before pasting. Do not state a number as measured unless it comes from a real run.

**Project name:** Offer Lens
**Tagline:** Understand an investor's term sheet in minutes, and decide what to negotiate. You approve every step.

## Inspiration

Most first-time founders sign the biggest legal document of their company with little help. A lawyer costs money and time. The headline number, the valuation, gets all the attention. The clauses that decide who gets paid, such as a 2x participating liquidation preference or a full-ratchet anti-dilution clause, are easy to miss. A higher valuation can be a worse deal.

We wanted a tool that a founder can use on the night an offer arrives. It should show what the offer really pays, point to the exact sentence behind every term, and leave the decision to the founder.

## What it does

Offer Lens is a chat app for founders.

1. The founder types what they know in normal words ("they offer $2M at $8M pre-money"), pastes a term sheet, attaches a file (PDF, Word, Excel, text), or clicks "Try a sample". No document is needed.
2. From a document, the AI extracts the key terms, each with the exact quote and a confidence score. In a conversation, the app notes each detail, names what is still missing, and asks for it. "I don't know" is a valid answer.
3. **Checkpoint 1.** The chat stops. The founder confirms or edits the terms.
4. Code (not the AI) calculates what the founder and the investor each receive at several sale prices. Every number has a formula the founder can open.
5. **It gives a clear opinion:** looks fair, negotiate first, or do not sign as written. Each reason comes with what to ask for and what the terms cost the founder in dollars. The opinion comes from fixed rules in code, so the same offer always gets the same answer. It judges the terms, and says openly that it cannot judge the investor as a person.
6. Offer Lens compares the offer with saved offers and finds the sale price where two offers pay the same.
7. It ranks the terms by how much they change the founder's payout, and sorts them into must-have, nice-to-have and can-give-up.
8. **Checkpoint 2.** The chat stops again. The founder sets priorities and approves the asks.
9. It produces a negotiation brief, a list of questions for a lawyer, and a calendar reminder for the offer's expiry date. These are files only. Nothing is sent to anyone.

A founder chatbot also answers wider questions (SAFEs, cap tables, runway) and declines unrelated requests. No sign-in is needed. Guest data stays in the browser.

## How we built it

- **Frontend and server:** Next.js (App Router, TypeScript), Tailwind CSS, Recharts, hosted on the Vercel free plan.
- **AI at runtime, free tiers only:** Gemini (free API) as the main model, Groq (free tier) as backup. A single wrapper handles retries, timeouts and fallback. Output is JSON checked against a zod schema.
- **Code for the math:** the payout waterfall, the comparison and the negotiation solver are plain TypeScript with unit tests (Vitest). The AI never does arithmetic.
- **Fixed pipeline:** the order of steps is set in code. The AI reads, explains and drafts inside steps.
- **Storage:** browser `localStorage` for guests. Optional Google or email-code sign-in with Supabase (free tier) and row-level security.
- **Safety:** names and emails are stripped before text reaches a model. Keys stay on the server. Size limits, rate limits, and a prompt-injection test case.
- **Built with AI help:** we used Claude Code to build, with parallel agents on separate branches. This is declared in `docs/AI_DISCLOSURE.md`.

Architecture diagram: `docs/architecture.png`.

## Challenges we ran into

- **Making the AI trustworthy on legal text.** We require a quoted sentence for each term and allow "not found" instead of a guess. Low-confidence terms are highlighted.
- **Keeping the math exact.** Language models are poor at arithmetic. We moved all calculation into tested code and kept only reading and explaining in the AI.
- **Staying free.** Free tiers have rate limits. We use short prompts, structured output, a backup model, and a clearly labeled saved result for the sample if the quota runs out.
- **Prompt injection.** A term sheet is untrusted text. We keep step order and math in code and test a document that tries to change the output.
- **A real pause in a chat.** The checkpoint state is stored so a page refresh does not skip the human review.
- **Keeping the site alive for judging.** Free Supabase projects pause when idle, so we added a daily keep-alive request.

## Accomplishments that we're proud of

- A full run with two human checkpoints that really stop the agent.
- Every number has a formula and every term has a quote.
- "Bigger valuation, worse deal" in one sentence: with a 2x participating preference, a $10M valuation can be worth about $4.9M to the founder at a $24M sale.
- The path from typed details to the opinion and the chart needs no AI at all, so it keeps working when the free quota is used up.
- Zero paid services at runtime. Judges can test it with no sign-in.
- Estimated time saved: from roughly 3 to 6 hours of manual work to about 11 to 18 minutes. **These are estimates.** No person has timed a run yet. What we measured: the machine part (extraction) takes 1.6 to 8.9 seconds. See docs/TIME_SAVED.md.
- Live test on 5 invented term sheets with planted clauses (2026-12-17, free Gemini and Groq models): 51 of 51 fields correct, 8 of 8 planted risky clauses flagged, 0 false flags, injection attempt resisted. This is a small smoke test, not a benchmark. See docs/SIMULATION_RESULTS.md. Chat test: 39 of 40 cases passed on the first run, and 40 of 40 on the latest run (2026-12-18). The code that reads typed offers is tested on 640 wordings.

## What we learned

- Human checkpoints work best when the person sees the evidence (the quote) next to each value.
- The best use of the AI here is reading and explaining. Code should do the math.
- Designing for free tiers forces good habits: short prompts, schemas, fallbacks.
- Be honest about limits. Saying "not found" is better than a confident wrong answer.

## What's next

- Read scanned PDFs (OCR).
- Model several rounds, multiple preferred series and convertible notes in the waterfall.
- Future dilution preview for a Series A.
- What-if changes after approval, without starting a new chat.
- Sign in with more providers once a free option exists.

## Built with

Next.js, React, TypeScript, Tailwind CSS, Recharts, Zod, Vitest, Gemini API (free tier), Groq API (free tier), Supabase (free tier), Vercel (free plan), Claude Code (build tool).

## Links

- Try it (no sign-in): https://offer-lens-one.vercel.app
- Code: https://github.com/Shaswat1110/offer-lens
- Video: `TODO: YouTube or Vimeo URL`
- Docs: README, `docs/ARCHITECTURE.md`, `docs/AI_DISCLOSURE.md`, `docs/TIME_SAVED.md`, `docs/HUMAN_JUDGMENT.md`, `docs/RESPONSIBLE_AI.md`

## Note on data

Please use made-up or non-confidential documents. Free AI tiers may use submitted text to improve their products. Offer Lens is decision support, not legal advice.
