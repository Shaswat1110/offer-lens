# Architecture

Offer Lens runs one fixed pipeline. **The order of steps is set in code, not by the AI.** The AI reads text, explains results and drafts documents. Code does all arithmetic. The founder decides at two checkpoints.

![Architecture diagram](architecture.png)

The same diagram as Mermaid (this renders on GitHub). The source file is [`architecture.mmd`](architecture.mmd).

```mermaid
flowchart LR
  classDef ai fill:#fde7c8,stroke:#b9770e,color:#1a1a1a
  classDef code fill:#d6e9f8,stroke:#1f618d,color:#1a1a1a
  classDef human fill:#d5f0d9,stroke:#1e8449,stroke-width:3px,color:#1a1a1a
  classDef store fill:#eeeeee,stroke:#666,color:#1a1a1a

  IN["Input<br/>paste, sample button, or PDF"]:::code
  PDF["PDF text read in the browser<br/>(free, file never uploaded)"]:::code
  CLEAN["Strip names and emails<br/>size and rate limits<br/>injection filter"]:::code
  EXT["Extraction (AI)<br/>terms as JSON with quote and confidence<br/>Gemini free, Groq free as backup"]:::ai
  VAL["Schema check (zod)<br/>reject bad shapes, retry once"]:::code
  CP1{{"CHECKPOINT 1 (human)<br/>founder confirms or edits terms<br/>low confidence shown in amber"}}:::human
  MATH["Payout math (code)<br/>waterfall at each exit value<br/>formula for every number"]:::code
  CMP["Compare offers (code)<br/>crossover exit vs saved offers"]:::code
  NEG["Negotiation solver (code)<br/>sensitivity ranking, walk-away line<br/>must-have, nice-to-have, can-give-up"]:::code
  EXPL["Plain-language explanation (AI)<br/>short by default, cannot change numbers"]:::ai
  CP2{{"CHECKPOINT 2 (human)<br/>founder sets priorities<br/>accepts or edits the asks"}}:::human
  EXP["Exports (AI drafts text, code builds files)<br/>negotiation brief, lawyer questions, .ics reminder"]:::ai
  OUT["Files the founder downloads<br/>nothing is sent to anyone"]:::code

  LOG[("Decision log<br/>every edit and approval")]:::store
  LS[("Browser localStorage<br/>guest data stays here")]:::store
  SB[("Supabase free tier<br/>optional sign-in, row-level security")]:::store
  SAVED[("Saved result<br/>shown if free quota is gone<br/>labeled in the UI")]:::store

  IN --> PDF --> CLEAN
  IN --> CLEAN
  CLEAN --> EXT
  EXT --> VAL --> CP1
  EXT -. "quota gone" .-> SAVED -.-> CP1
  CP1 --> MATH --> CMP --> NEG --> EXPL --> CP2 --> EXP --> OUT

  CP1 --> LOG
  CP2 --> LOG
  LOG --> LS
  LOG -. "if signed in" .-> SB
  CMP <--> LS
  CMP <-. "if signed in" .-> SB
```

Colour key: orange = AI step, blue = plain code, green = human checkpoint, grey = storage.

## Which steps are AI and which are code

| Step | Who does it | Why |
|---|---|---|
| Read a PDF to text | Code, in the browser | Free, and the file never leaves the device. Scanned PDFs (images) are not supported yet. |
| Strip names and emails | Code | Cheap and predictable. Done before any text goes to a model. |
| Extract terms with quoted clauses | **AI** (Gemini free, Groq free as backup) | Reading messy legal text is what language models are good at. |
| Validate the AI output | Code (zod schema) | A bad shape is rejected and retried once. Nothing unchecked reaches the math. |
| Checkpoint 1 | **Human** | The founder confirms or edits every term. The math uses the confirmed values only. |
| Payout waterfall | Code | Arithmetic must be exact and testable. The AI never does arithmetic. |
| Compare with past offers | Code | Finds the crossover exit where two offers pay the founder the same. |
| Negotiation solver | Code | Ranks terms by how much founder payout they change. Sorts them into must-have, nice-to-have and can-give-up. |
| Plain-language explanation | **AI** | Only rewrites results that code already computed. It receives the numbers and cannot change them. |
| Checkpoint 2 | **Human** | The founder sets priorities and accepts or edits the asks. |
| Brief, lawyer questions | **AI** drafts the text | Starts from the confirmed terms and the founder's priorities. |
| `.ics` reminder file | Code | A fixed file format. No AI needed. |

## Attached files

`lib/files/readFile.ts` is the one entry point. It picks a reader by file name and reads **in the browser**; the file is never uploaded. Parsers load lazily (dynamic import), so the first page stays light.

| Type | Reader |
|---|---|
| PDF | pdf.js (`lib/pdf.ts`) |
| .docx | `mammoth` (BSD-2-Clause) |
| .xlsx | `read-excel-file` (MIT). The `xlsx` npm package is not used: it is unmaintained and has known vulnerabilities. Old `.xls` is refused with a plain message. |
| CSV, TXT, MD, JSON, RTF | small readers in `lib/files/parsers.ts` |

Limits: 10 MB per file, text cut to 16,000 characters, spreadsheets cut to 5 sheets, 200 rows and 30 columns. Errors are plain (password protected, empty, damaged, unsupported, too big, scanned image).

How an attachment is used:
- At the input step, a file that `offerDetect` reads as an offer fills the box, like pasted text. The founder still presses Send.
- Any other file, and every file at a later step (including paused checkpoints), is **context for a question only**. It goes in `attachment` on `POST /api/chat`. It cannot change the step, the terms or a checkpoint.
- The server validates it (shape, kind, 16,000 character input limit, 6,000 characters kept), removes personal data, drops lines that give orders to an AI, and puts it in the system prompt inside `<attached_file>` as untrusted DATA.
- The saved chat keeps the file name, kind, size and a clipped text. Only the 3 newest attachments keep their text.

## Data flow

1. **Input.** The founder pastes text, clicks "Try a sample", or uploads a PDF. PDF text is read in the browser.
2. **Clean.** The server route checks size and rate limits, strips names and emails, and screens for obvious injection text.
3. **Extract.** `POST /api/extract` sends the cleaned text to the model wrapper. The wrapper tries Gemini, then Groq. If both are out of free quota, it returns a saved result for the sample term sheets, and the UI says "saved result".
4. **Validate.** The reply must match the `ExtractionResult` shape in `lib/types.ts`. Each field has `value`, an exact `quote`, and a `confidence`. A missing term is `null`, never a guess.
5. **Checkpoint 1.** The chat stops and shows a card. Fields below 0.7 confidence are highlighted. The founder edits or approves. Each edit is written to the decision log.
6. **Compute.** Code builds the payout table, the formulas, the comparison and the negotiation levers from the confirmed `Terms`.
7. **Explain.** The AI writes a short explanation from those results.
8. **Checkpoint 2.** The chat stops again. The founder sets priorities and approves or edits the asks.
9. **Export.** The brief, the lawyer questions and the `.ics` file are built for download. The app sends nothing to anyone.

## Storage

| Data | Guest (no sign-in) | Signed in (optional) |
|---|---|---|
| Offers, history | Browser `localStorage` | Supabase Postgres, one row set per user |
| Checkpoint state (so a refresh keeps the pause) | Browser `localStorage` | Supabase |
| Decision log | Browser `localStorage` | Supabase |
| Access control | Not needed. Data never leaves the browser. | Row-level security: a user reads and writes only their own rows |
| Delete | "Delete my data" clears the browser store | "Delete my data" removes the user's rows |

The text of the term sheet is sent to a model provider for extraction. It is cleaned first, but it does leave the browser at that step. See [RESPONSIBLE_AI.md](RESPONSIBLE_AI.md).

## Secrets and hosting

- API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) exist only in server environment variables. The browser gets only the public Supabase URL and anon key.
- Hosting: Vercel free plan. Database: Supabase free tier. A daily keep-alive request stops the free Supabase project from pausing during judging.

## Failure behaviour

| Failure | What happens |
|---|---|
| Gemini rate-limited or down | Groq is used. The UI shows which model answered. |
| Both models unavailable | A saved result is shown for sample term sheets, clearly labeled. Other input shows a plain error. |
| Model returns a bad shape | One retry, then an error. The founder can still type the terms in by hand at Checkpoint 1. |
| Field not found in the document | Value is `null`. Checkpoint 1 asks the founder to fill it in. |
| Page refresh at a checkpoint | The checkpoint state is stored, so the pause stays. |
