# Responsible AI

Offer Lens is decision support, **not legal advice** and not financial advice. A founder should have a lawyer review any real term sheet before signing.

## Data used

| Data | Source | Notes |
|---|---|---|
| Term sheets the user pastes or uploads | The user | Processed to extract terms. Use made-up or non-confidential documents |
| Sample term sheets | Invented by the team | No real people or firms |
| Market-norm table | Hand-written from public documents (NVCA model documents, YC SAFE) | Each norm cites its source. It is a guide, not a survey |
| Model training data | Not ours | We do not train or fine-tune any model |

The project uses no real third-party personal data. The demo uses invented offers and public templates only.

## Privacy

- **Guest data stays in the browser.** Offers, checkpoint state and the decision log are saved in the browser's `localStorage` for guests.
- **Text sent to a model is cleaned first.** Names and email addresses are stripped before the text goes to Gemini or Groq. Stripping is automatic and imperfect. It will not catch everything (for example a company name that identifies a person).
- **Free AI tiers may use inputs.** Free API tiers from the model providers may use submitted text to improve their products. This is the cost of free access. The app says so in the interface, and tells users not to paste real confidential documents.
- **Sign-in is optional.** If a user signs in, their offers are stored in Supabase with row-level security, so a user can read and write only their own rows.
- **API keys stay on the server.** They are never sent to the browser.
- **Delete my data.** Signed-in users can delete all their data, or their account, with one button. Guests delete offers in History.
- **No tracking added by us.** Hosting providers may keep standard server logs.

## Limitations

- **Single round, simplified waterfall.** The payout math covers one priced round with one investor class. Real cap tables have several rounds, option exercises, debt and conversion events. Results are illustrative.
- **Assumptions are shown.** Each calculation lists its assumptions (for example how the option pool is treated).
- **Extraction errors.** The AI can misread, miss or confuse clauses, especially in unusual wording. This is why Checkpoint 1 shows the quote and confidence for every term.
- **Scanned PDFs are not supported.** PDFs that are only images have no text to read.
- **Language.** Built and tested on English term sheets in US venture style. Terms from other legal systems may be misread.
- **Free-tier limits.** When the free quota is used up, the app can show a saved result for the sample. It is clearly labeled and is not a fresh analysis.
- **Small test set.** The simulator uses a handful of synthetic term sheets. See [SIMULATION_RESULTS.md](SIMULATION_RESULTS.md) for what it did and did not measure.

## Bias and failure cases

| Risk | What can happen | What we do |
|---|---|---|
| Wrong term read as right | A wrong number changes the payout and the advice | Quote and confidence at Checkpoint 1. The founder confirms |
| Invented value | The model fills a missing term with a guess | Missing terms must be `null`. The schema allows null. The test set includes a sheet with missing terms |
| Prompt injection | Text inside a document says "ignore previous instructions" | The document is treated as data. Step order and math are in code. The simulator includes an injection case. The model output is schema-checked |
| Over-trust in the AI | The founder skips the checks | Two pauses by design. Formulas and quotes are one click away |
| Market-norm bias | "Standard" is based on US venture norms, mostly for software startups | The table cites its source and is labeled as a guide. It does not apply everywhere |
| Unequal access | Founders without a lawyer or finance background | The app explains terms in plain language. It is free and needs no sign-in |
| Extraction quality varies by document style | Poorly formatted or non-English documents work worse | Confidence is shown. The founder can type terms by hand at Checkpoint 1 |
| The opinion is taken as an order | The founder signs or refuses because the app said so | It is labeled as a suggestion from fixed rules. Reasons, sources and unknown terms are shown. It says it cannot judge the investor or the market price, and lists how to check the investor |
| Over-reliance on the negotiation ranking | The ranking reflects money impact, not the founder's values | Checkpoint 2 lets the founder set priorities |

## Why a human decides

The consequences of signing a term sheet are large and hard to undo. The AI can misread. The solver can rank terms but cannot know the founder's goals, relationships or risk tolerance. So the agent drafts, calculates and explains, and the founder approves at two checkpoints. The agent never contacts anyone.

## Frugality

Free models only at runtime (Gemini free tier, Groq free tier). Short prompts, structured outputs, and code (not the model) for all arithmetic keep token use low. Hosting is on free tiers. Measured token counts go in [TIME_SAVED.md](TIME_SAVED.md) once real runs are done.

## Reporting a problem

Questions or problems: https://github.com/Shaswat1110/offer-lens/issues
