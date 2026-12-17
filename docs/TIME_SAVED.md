# Time-Saved Report

**Task:** evaluate an investor term sheet and decide how to respond.

> **Status of the numbers.** The "before" column is a **reasoned estimate**, not a measurement. It rests on one assumption: a first-time founder with a PDF reader and a spreadsheet, and no finance background. The human parts of the "after" column are also **estimates**. What we **measured** (2026-12-17, local server, live free-tier models) is machine time, token counts and call counts. Those are in the tables below with the method. **No person has timed a manual run or an Offer Lens run yet.** Cells that need a human timer say so. Do not quote them as results.

## Before: the manual process (estimate)

A first-time founder with no finance background, and no tool beyond a PDF reader and a spreadsheet.

| Step | What the founder does | Low (min) | High (min) | Reasoning |
|---|---|---|---|---|
| 1. Read the term sheet | Read 5 to 15 pages of legal text, look up unfamiliar terms (participation, ratchet, pro rata), note the key numbers | 45 | 90 | About 3 to 6 pages of dense text per 15 minutes, plus looking up terms |
| 2. Build a payout model | Create a spreadsheet of what founders and investor each receive at several sale prices, including the preference and participation rules | 60 | 120 | Needs the waterfall logic, tests for edge cases, and a chart. Easy to get wrong |
| 3. Compare with other offers | Rebuild the model for each other offer and find where they cross | 30 | 60 | Roughly half the model time per extra offer when the sheet is reused |
| 4. Decide what to negotiate | Change one term at a time in the model and see the effect | 30 | 60 | One recalculation per term, about 5 terms |
| 5. Prepare questions and notes | Write a list of questions for a lawyer and a negotiation brief | 30 | 60 | Writing and organising |
| **Total** | | **195 (3 h 15 min)** | **390 (6 h 30 min)** | Midpoint about 4 h 40 min |

Not counted: waiting for a lawyer, and time spent worrying about getting it wrong.

## After: with Offer Lens (estimate)

| Step | What the founder does | Estimate (min) | Notes |
|---|---|---|---|
| 1. Paste or upload | Paste text or upload a PDF | 1 | |
| 2. Checkpoint 1 | Check the extracted terms against the quoted clauses, fix any errors | 3 to 6 | Longer if the document is unusual |
| 3. Read the results | Look at the chart, open the formula for one or two numbers | 3 to 5 | |
| 4. Checkpoint 2 | Set priorities, accept or edit asks | 3 to 5 | |
| 5. Exports | Download the brief, lawyer questions, calendar file | 1 | |
| **Total** | | **11 to 18** | Human time is an estimate. Machine time was measured: see "Measured machine time" below (about 2 to 9 seconds per extraction, 1.6 to 8.3 seconds per chat answer) |

## Estimated saving

| | Low | Mid | High |
|---|---|---|---|
| Before | 195 min | 293 min | 390 min |
| After | 11 min | 15 min | 18 min |
| **Saved (estimate)** | **177 min** | **278 min** | **379 min** |
| Saved as a share of the manual time | 91% | 95% | 97% |

These are reasoned estimates, not measurements. A founder still needs a lawyer to review a real term sheet. Offer Lens saves the first pass, not the legal review. The saving is also smaller when the offer is unusual and Checkpoint 1 needs many edits.

## Measured machine time

Method: `scripts/simulate-founder.ts` (5 invented term sheets, one `POST /api/extract` each, 65 s apart to respect free limits) against a local `next dev` server, with live keys. Time is wall-clock from request to response, measured by the script. Tokens come from the provider's usage field, returned by `/api/extract`. Chat timing and tokens come from 3 direct `callLLM` calls with the saved Northwind terms in the system prompt. One run, one machine, one day. Network and provider load change these numbers.

| Measure | Result |
|---|---|
| Extraction time, 5 cases (first run) | 1.6, 3.5, 5.0, 8.7, 8.9 s. Median 5.0 s. |
| Extraction time, 5 sample documents (second run) | 2.2, 2.7, 4.7, 5.3, 7.7 s. Median 4.7 s. |
| Extraction tokens, in / out per call (first run, 5 cases) | 668 to 815 in, 530 to 636 out. Sum 3,643 in / 2,888 out. |
| Extraction tokens, in / out per call (second run, 5 samples) | 767 to 967 in, 535 to 806 out. Sum 4,139 in / 3,332 out. |
| Chat answer time (3 calls) | 1.6, 3.7, 8.3 s |
| Chat tokens, in / out per answer (3 calls) | about 2,350 in, 139 to 163 out |
| Model that answered | Gemini `gemini-3.5-flash-lite` for 9 of 10 extractions. 1 of 10 (S5) came from the Groq backup. All 3 timed chat calls: Gemini. |
| Payout math, charts, exports | Run in code, no model call. Not timed separately (not a bottleneck). |

Not measured: the time a person needs at each checkpoint, upload and PDF parsing time on a real PDF, and time in a deployed (not local) app.

## Measurement protocol (to replace the estimates with real numbers)

Do this before submitting if time allows. Even 3 runs per column is useful.

1. **Test documents.** Use the invented sample term sheets in `data/samples/` (at least 2 different ones). Use the same documents for the manual and the tool runs.
2. **Testers.** At least 2 people. Prefer one who is not a developer. Write down their experience level. Do not use anyone who has seen the answers.
3. **Manual run.** The tester gets the term sheet, a spreadsheet tool and a blank note. Task: find what the founder receives at 1x, 2x, 5x and 10x the post-money sale price, say which terms to negotiate, and write 5 lawyer questions. Start a timer. Stop when they say they are done. Record the time per step if possible.
4. **Tool run.** A different term sheet (or the same tester after a day). Open the live site in a private window. Start the timer on first click. Stop when the three exports are downloaded. Record the time at each checkpoint.
5. **Check quality, not only speed.** Compare the payout numbers from the manual run against the tool. Record any difference. Record which terms the tester found by themselves versus which only the tool flagged.
6. **Record everything below.** Fill the table. Keep the raw timer notes in the repo (`docs/timing-notes/`) if possible.
7. **Report honestly.** Report the median and the range. Report failed runs too.

### Results table (fill from real timed runs)

| Run | Tester (experience) | Document | Method | Total time (min) | Checkpoint 1 time (min) | Checkpoint 2 time (min) | Errors in output | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | Not run: needs a human tester | Not run | Manual | Not measured (estimate: 195 to 390 min) | n/a | n/a | Not measured | No human has timed a manual run. |
| 2 | Not run: needs a human tester | Not run | Manual | Not measured (estimate: 195 to 390 min) | n/a | n/a | Not measured | |
| 3 | Automated script, not a human | S3 (capped participation) | Offer Lens, machine part only | Not measured. Machine part: 8.7 s | Not measured | Not measured | Extraction 11/11 fields correct | Extraction only. Human checkpoint time is missing. |
| 4 | Automated script, not a human | S1 (aggressive) | Offer Lens, machine part only | Not measured. Machine part: 3.5 s | Not measured | Not measured | Extraction 10/10 fields correct | Extraction only. |
| 5 | Automated script, not a human | S5 (missing terms) | Offer Lens, machine part only | Not measured. Machine part: 8.9 s | Not measured | Not measured | Extraction 10/10 fields correct | Answered by the Groq backup. Extraction only. |

| Summary | Manual | Offer Lens |
|---|---|---|
| Median total time (min) | Not measured (estimate: 195 to 390) | Not measured (estimate: 11 to 18; machine part measured at about 0.1 min median) |
| Range (min) | Not measured | Not measured |
| Time saved (min and %) | Not measured. The estimated saving above stays an estimate. | |

### Model use per run (for the frugality score)

Measured on 2026-12-17 from the provider usage fields (method in "Measured machine time"). A "full run" here is one extraction and a short chat of 3 questions. The number of chat questions depends on the founder.

| Measure | Value |
|---|---|
| AI calls per full run | 1 extraction + 1 per chat question that passes the rule guard (3 questions: 4 calls). Payout math, charts and exports use 0 calls. |
| Tokens per extraction (input / output) | 668 to 967 in, 530 to 806 out (10 calls). Mean about 780 in / 620 out. |
| Tokens per chat answer (input / output) | about 2,350 in, 139 to 163 out (3 calls) |
| Tokens per full run (1 extraction + 3 chat answers) | about 7,800 in / 1,100 out, computed from the means above. This is arithmetic on measured values, not a separate run. |
| Output tokens caveat | For Gemini the count is `candidatesTokenCount`, which does not include hidden reasoning tokens, if any. The provider dashboard may show a higher total. |
| Cost per run | 0 (free tiers only, no billing on the keys) |
| Free-tier requests available per day | Groq `openai/gpt-oss-120b`: 100 requests/day, 200,000 tokens/day, 8,000 tokens/min (published limits, checked 2026-12-17). Gemini: Google does not publish exact limits for this model; they are only in the AI Studio dashboard. **Not measured.** |
| Chat quality test (`npm run test:chat`, 40 cases) | 39 of 40 passed: 36 answered by the live model (Gemini, 0 by the backup), 4 by the rule guard with no model call. The 1 failure (case 22) did not repeat on one rerun: see `docs/SIMULATION_RESULTS.md`. |
