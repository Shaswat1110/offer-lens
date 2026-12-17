# Time-Saved Report

**Task:** evaluate an investor term sheet and decide how to respond.

> **Status of the numbers.** The "before" column is a **reasoned estimate**, not a measurement. The "after" column is also an **estimate** until the timed runs below are filled in. Cells marked `TODO-MEASURE` are empty on purpose. Do not quote them as results until a person has timed a real run.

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
| **Total** | | **11 to 18** | Machine time is about 30 to 60 seconds (estimate) |

## Estimated saving

| | Low | Mid | High |
|---|---|---|---|
| Before | 195 min | 293 min | 390 min |
| After | 11 min | 15 min | 18 min |
| **Saved (estimate)** | **177 min** | **278 min** | **379 min** |
| Saved as a share of the manual time | 91% | 95% | 97% |

These are reasoned estimates, not measurements. A founder still needs a lawyer to review a real term sheet. Offer Lens saves the first pass, not the legal review. The saving is also smaller when the offer is unusual and Checkpoint 1 needs many edits.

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
| 1 | TODO-MEASURE | TODO-MEASURE | Manual | TODO-MEASURE | n/a | n/a | TODO-MEASURE | |
| 2 | TODO-MEASURE | TODO-MEASURE | Manual | TODO-MEASURE | n/a | n/a | TODO-MEASURE | |
| 3 | TODO-MEASURE | TODO-MEASURE | Offer Lens | TODO-MEASURE | TODO-MEASURE | TODO-MEASURE | TODO-MEASURE | |
| 4 | TODO-MEASURE | TODO-MEASURE | Offer Lens | TODO-MEASURE | TODO-MEASURE | TODO-MEASURE | TODO-MEASURE | |
| 5 | TODO-MEASURE | TODO-MEASURE | Offer Lens | TODO-MEASURE | TODO-MEASURE | TODO-MEASURE | TODO-MEASURE | |

| Summary | Manual | Offer Lens |
|---|---|---|
| Median total time (min) | TODO-MEASURE | TODO-MEASURE |
| Range (min) | TODO-MEASURE | TODO-MEASURE |
| Time saved (min and %) | TODO-MEASURE | |

### Model use per run (for the frugality score)

Fill these from provider dashboards or from the app's logs. Estimates are not measurements.

| Measure | Value |
|---|---|
| AI calls per full run | TODO-MEASURE |
| Tokens per full run (input / output) | TODO-MEASURE |
| Cost per run | 0 (free tiers only) |
| Free-tier requests available per day (check provider page on the day) | TODO-MEASURE |
