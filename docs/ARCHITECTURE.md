# Architecture

Offer Lens runs one fixed pipeline. **The order of steps is set in code, not by the AI.** The AI reads documents and answers questions. Code does all arithmetic, gives the opinion and builds the files. The founder decides at two checkpoints.

![Architecture diagram](architecture.png)

The same diagram as Mermaid (this renders on GitHub). The source file is [`architecture.mmd`](architecture.mmd).

```mermaid
flowchart TB
  classDef ai fill:#f6ecd0,stroke:#a86c08,color:#0f1e2e
  classDef code fill:#dde8f1,stroke:#23425c,color:#0f1e2e
  classDef human fill:#e2eadb,stroke:#3d5632,stroke-width:4px,color:#0f1e2e
  classDef store fill:#eeeeee,stroke:#666,color:#0f1e2e

  CHAT["Type the details in the chat<br/>code reads them, names what is missing"]:::code
  FILE["Paste, sample or file<br/>files are read in the browser"]:::code
  CLEAN["Remove emails, phones, names<br/>size and rate limits"]:::code
  EXT["Extract terms (AI)<br/>value + exact quote + confidence<br/>Gemini free, Groq free as backup"]:::ai
  VAL["Check the answer (code)<br/>no real quote: the value is removed"]:::code
  CP1{{"CHECKPOINT 1 (human)<br/>confirm or correct every term"}}:::human
  OPI["Opinion (fixed rules)<br/>fair, negotiate, or not as written"]:::code
  MATH["Payout math (code)<br/>a formula for every number"]:::code
  CMP["Compare offers (code)<br/>exact crossover price"]:::code
  NEG["Rank the asks (code)<br/>by gain for the founder"]:::code
  CP2{{"CHECKPOINT 2 (human)<br/>set priorities, accept, edit or drop asks"}}:::human
  OUT["Brief, lawyer questions, .ics (code)<br/>files only, nothing is sent"]:::code
  QA["Founder questions (AI)<br/>at any step, changes nothing"]:::ai
  DB[("Browser storage for guests<br/>Supabase if signed in<br/>offers and decision log")]:::store
  SAVED[("Saved result for samples<br/>if the free quota is gone, labeled")]:::store

  FILE --> CLEAN --> EXT --> VAL --> CP1
  CHAT --> CP1
  CHAT -. "unclear sentence" .-> CLEAN
  EXT -. "quota gone" .-> SAVED -.-> CP1
  CP1 --> OPI --> MATH --> CMP --> NEG --> CP2 --> OUT
  QA -. "context only" .- CP1
  CP1 --> DB
  CP2 --> DB
```

Colour key: gold = AI step, blue = plain code, green = human checkpoint, grey = storage.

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
| Opinion on the offer | Code (`lib/verdict.ts`) | Fixed rules, so the same offer always gets the same answer. It names the terms it was not told. |
| Founder questions | **AI** | Answers in plain language at any step. It gets the opinion as context and cannot change a term or a step. |
| Checkpoint 2 | **Human** | The founder sets priorities and accepts or edits the asks. |
| Brief, lawyer questions | Code | Built from the confirmed terms and the approved asks. |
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

1. **Input.** The founder types details in the chat, pastes text, clicks "Try a sample", or attaches a file. Typed details are read by code (`lib/chat/gather.ts`), which names what is missing. The AI gives a second reading only when a sentence is unclear. Files are read in the browser.
2. **Clean.** The server route checks size and rate limits, strips names and emails, and screens for obvious injection text.
3. **Extract.** `POST /api/extract` sends the cleaned text to the model wrapper. The wrapper tries Gemini, then Groq. If both are out of free quota, it returns a saved result for the sample term sheets, and the UI says "saved result".
4. **Validate.** The reply must match the `ExtractionResult` shape in `lib/types.ts`. Each field has `value`, an exact `quote`, and a `confidence`. A missing term is `null`, never a guess.
5. **Checkpoint 1.** The chat stops and shows a card. Fields below 0.7 confidence are highlighted. The founder edits or approves. Each edit is written to the decision log.
6. **Compute.** Code builds the payout table, the formulas, the comparison and the negotiation levers from the confirmed `Terms`.
7. **Opinion.** Fixed rules say if the terms look fair, need negotiation, or should not be signed as written.
8. **Checkpoint 2.** The chat stops again. The founder sets priorities and approves or edits the asks.
9. **Export.** The brief, the lawyer questions and the `.ics` file are built for download. The app sends nothing to anyone.

## Storage

| Data | Guest (no sign-in) | Signed in (optional) |
|---|---|---|
| Offers, history | Browser `localStorage` | Supabase Postgres, one row set per user |
| Checkpoint state (so a refresh keeps the pause) | Browser `localStorage` | Supabase |
| Decision log | Browser `localStorage` | Supabase |
| Access control | Not needed. Data never leaves the browser. | Row-level security: a user reads and writes only their own rows |
| Delete | Delete each offer in History, or clear the browser's site data | "Delete my data" removes the user's rows |

The text of the term sheet is sent to a model provider for extraction. It is cleaned first, but it does leave the browser at that step. See [RESPONSIBLE_AI.md](RESPONSIBLE_AI.md).

## Secrets and hosting

- API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) exist only in server environment variables. The browser gets only the public Supabase URL and anon key.
- Hosting: Vercel free plan. Database: Supabase free tier. A daily keep-alive request stops the free Supabase project from pausing during judging.

## Failure behaviour

| Failure | What happens |
|---|---|
| Gemini rate-limited or down | Groq is used. |
| Both models unavailable | A saved result is shown for sample term sheets, clearly labeled. Other documents show a plain error. Typing the details still works, because it needs no AI. |
| Model returns a bad shape | One unreadable field is left empty for the founder. If the whole answer is unusable, the other model is tried. |
| Field not found in the document | Value is `null`. Checkpoint 1 asks the founder to fill it in. |
| Page refresh at a checkpoint | The checkpoint state is stored, so the pause stays. |
