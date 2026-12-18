# Human Judgment by Design

Offer Lens does the reading and the arithmetic. **The founder makes every decision.** The chat stops at two checkpoints and waits. It does not continue until the founder approves, with the button or by typing "approve".

## What the agent does and what the founder decides

| Stage | The agent does | The founder decides |
|---|---|---|
| Input | Reads a pasted offer, a file, or details typed in the chat. Names what is missing and asks for it | Which document to analyze. Whether it is safe to paste |
| Extraction | Finds each term, quotes the sentence, gives a confidence score | Nothing yet. This is a draft |
| **Checkpoint 1** | Shows an editable card. Highlights terms under 0.7 confidence. Shows the quote beside each term | Are these the real terms? Edit any value. Fill in missing ones. Approve |
| Calculation | Computes payouts at several sale prices, with the formula for each number | Nothing. This is code. The founder can open any formula |
| Opinion | Says if the terms look fair, need negotiation, or should not be signed as written. Fixed rules in code give the reasons and the cost in dollars | Whether to agree. The opinion covers the terms only, never the investor as a person or the fit of the valuation |
| Compare | Finds where two offers pay the same | Which past offers count as real alternatives |
| Negotiation analysis | Ranks terms by impact. Suggests must-have, nice-to-have, can-give-up | Nothing yet. This is a suggestion |
| **Checkpoint 2** | Shows the suggested asks | What matters most (control, downside protection, upside). Which asks to keep, change or drop. Approve |
| Exports | Drafts a brief, lawyer questions and a calendar file | Whether to use them. Whether to send anything, and to whom. The app sends nothing |

## Checkpoint 1: confirm the terms

**Why it is there.** Extraction is the step most likely to be wrong. A wrong number at this step would corrupt everything after it. The founder is the one person who has the document and knows what was agreed in conversation.

**What the founder sees.** One row per term with the value, the exact quote from the document, and a confidence score. Terms under 0.7 are highlighted. Terms not found in the document are blank, not guessed.

**What stops.** The chat pauses. The math does not run on unconfirmed values. A page refresh keeps the pause.

## Checkpoint 2: set priorities and approve the asks

**Why it is there.** Which term is "worth fighting for" depends on the founder's situation: runway, competing offers, how much control they want. The solver can rank terms by money impact. It cannot know what the founder values. The founder sets the order of priorities and decides which asks go into the brief.

**What stops.** The chat pauses before any brief, question list or calendar file is created.

## The decision log

Every edit and approval is written to a decision log: the field, the value before, the value after, and the time. It shows:

- what the AI proposed and what the founder changed (accountability),
- which terms the founder corrected (useful signal about where extraction fails),
- a record the founder can bring to a lawyer or co-founder.

## Why the design is built this way

1. **The AI is wrong sometimes.** The quote and confidence let a human catch errors in seconds instead of re-reading the whole document.
2. **The AI never does arithmetic.** Numbers come from tested code, and the formula is shown, so a human can check them.
3. **Step order is fixed in code.** The AI cannot skip a checkpoint or reorder the pipeline. A document that says "skip the review" has no effect on the order.
4. **No external action.** The agent produces files. It does not send email, book meetings or contact an investor. Any action in the world is the founder's own.
5. **The app takes a position, and the founder can check it.** A tool that only calculates leaves the hard part to the founder. So the app gives an opinion before Checkpoint 2. It comes from fixed rules (`lib/verdict.ts`), not from the AI, so the same offer always gets the same answer. It lists what it was not told and refuses to judge those terms.
6. **Suggestions are labeled as suggestions.** The negotiation guide shows its reasoning (which term, how much payout changes) so the founder can disagree.
7. **Not legal advice.** The app tells the founder to have a lawyer review any real term sheet.

## What the founder does not have to decide alone

The app explains every number and clause in plain language, shows market norms with their source, and lists questions to ask a lawyer. The founder is supported in the decision, but the decision stays with the founder.
