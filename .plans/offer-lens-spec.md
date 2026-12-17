# Offer Lens: the plan in plain words (v5)

**Only <u>underlined text</u> is new in this version. You can skip everything else.**
1. <u>Design now runs as a parallel agent, not as the first step.</u>
2. <u>New section: line-by-line check against the hackathon rules.</u>
3. <u>New gap found: the site must stay alive during judging (Dec 19 to Jan 8).</u>
4. <u>The 7 tasks now run as 7 separate sessions you can open from the sidebar, each on its own git branch and worktree. Design and math start first. Nothing merges until you say so.</u>

## What we are building
A chat website for startup founders. The founder pastes or uploads an investor's offer (a "term sheet"). Inside the chat:
1. The app reads the offer and pulls out the key terms, with the exact sentence each came from.
2. It shows how much money the founder really gets at different company sale prices, with the formula.
3. It compares the offer with past offers the founder saved.
4. It suggests what to fight for and what to give up, and makes a brief, a lawyer question list and a calendar reminder file.

The chatbot is **founder-centric**: it is set up as a fundraising and negotiation advisor. It knows the user's offer, uses a cited table of market norms (NVCA, YC SAFE), answers wider founder questions (SAFEs, cap tables, runway, hiring) and politely declines unrelated requests. The app never sends anything to anyone.

**Removed from scope:** investor research (niche). No search tool needed. The "sources" rule is met by quoted clauses, shown formulas and cited norms.

## What the Devpost page requires (I read it)
- Students only, teams of 2 to 4. Teammate must join the project on Devpost.
- Free AI models only at runtime (Gemini free, Groq free as backup).
- Hand in: project page, 3-minute video, free test link, public repo, diagram, AI list, time-saved report, "human decides" section, "responsible AI" section.
- Scoring: time saved 25%, human judgment 20%, reliability 20%, free/accessible 15%, easy to use 10%, docs 10%.
- Disqualified for: paid AI, hidden AI use, late submission.
- **A saved draft is NOT judged. Press "Submit".**

## Deadline and time
Devpost shows three deadlines. We use the safest: **Dec 18, 5:00 PM Paris = 9:30 PM India.** Goal: submit by **7:00 PM India on Dec 18.** Now: 8 PM India on Dec 17, so about 23 hours, about 16 of them working hours after sleep.

## Decisions so far
- Solo build with parallel agents; teammate registers, helps with video voice and proofreading.
- Whole project, not only a demo. Video wow moment: bigger valuation, worse deal.
- Sample button uses live AI first. If the free quota is gone, it shows a clearly labeled "saved result".
- Input: paste, sample, **PDF upload (required)**. PDF text is read in the browser (free). Scanned PDFs are a second step.
- Real public documents (NVCA model term sheet, YC SAFE, law-firm templates) plus a few invented offers for the "worse deal" moment. The GPU is only for offline testing.
- Hosting on Vercel (free). Sign-in is optional and never forced: Google and email link, saved offers in a Supabase cloud database. Apple and phone login need paid services, so they go in docs as "future work".
- Checkpoints are inside the chat like plan mode: the chat stops, shows a card, and waits for Approve or Edit. A refresh keeps the paused state. Every edit goes into a decision log.
- Step order is fixed in code. The AI only reads, explains and writes inside steps.
- Accounts are set up in stages. You make the Supabase account and all API keys yourself. I never enter keys or passwords.
- Product name: you will choose (placeholder "Offer Lens").

## Design: <u>runs as its own parallel agent (not a blocker)</u>
<u>The design agent works at the same time as the logic agents (math, AI reading, database, docs). None of those need the final look. The screens agent waits for the design pick, then applies it.</u> You said the first mockup looked bad, with too many buttons. New rules:
- Target: flagship quality like Stripe, with Mercury's calm. Nothing generic.
- **One main button per screen.** Other actions are quiet text links or sit inside menus. The home page has the chat box, one primary Send, and small text options (Try a sample, Upload PDF).
- <u>The design agent uses the 21st skill</u> and the design-references library (Stripe, Mercury and others) to find real, polished components. Build a draft on **localhost** that you open in the browser. You pick from it. No screenshots.
- Then lock one font pair, one color set, spacing scale and motion rules.
- Animations and button states (hover, press, loading, disabled reason) in the right places: chat messages, checkpoint cards, charts drawing in, page changes.
- Skills used: 21st, frontend-design, design-taste-frontend, design-references, better-ui, animate, agentation (annotate the live page for feedback), ste (plain language), web-design-guidelines (final audit).

## Database and security (must be strong)
- Supabase with row-level security: a user can only read and write their own rows.
- API keys only on the server, never in the browser. `.env*` in `.gitignore`, `.env.example` provided.
- Input checks on every request, size limits on uploads, rate limits per visitor, security headers.
- Prompt-injection defense and tests ("ignore previous instructions" must not work).
- Names and emails are stripped before text goes to any model. "Delete my data" button.
- Final scan: no keys in code or git history, no paid service.

## <u>How the work is split: 7 visible sessions, one branch and worktree each</u>
<u>Each task is a real session in your sidebar, not a hidden helper. You can open, read, steer or stop any of them. I tell you each session's name the moment it starts. Order: **session 1 (design) and session 2 (math) start first**, then the other five. Sessions never touch each other's files. **I merge nothing until you say so.** Each session ends with its work on its own branch and a short report.</u>
<u>Before any session starts, I do three things in the main folder: write `CLAUDE.md`, run `git init`, and commit a project scaffold plus the shared data shapes. Worktrees need that first commit.</u>

<u>Start order:</u> design, math, then the five below.
1. Money math and tests (no AI).
2. AI reading, PDF reading, backup AI, the founder chatbot instructions and test list.
3. Chat shell, in-chat checkpoint cards, decision log.
4. Charts, compare and negotiation pages, exports (brief, lawyer questions, calendar file).
5. Sign-in, cloud database, security, delete-my-data.
6. Docs, diagram, test scripts, Devpost text.
7. Design lead: the draft, the design rules, the final audit and motion pass.
I fix shared data shapes first (30 minutes) so sessions do not collide.

## Order of work
1. Write `CLAUDE.md`, save this plan as `.plans/offer-lens-spec.md`.
2. Set up the project and shared data shapes. <u>Run `git init` and make the first commit.</u>
3. <u>Start session 7 (design) and session 1 (math) first, then the other five. The design session shows you a localhost draft; you choose; the screens session applies it. I report each session's name when it starts.</u>
4. <u>When you say so, I merge the branches one by one and test after each merge.</u>
5. Deploy on Vercel.
6. Test like a judge: private window, no login, both checkpoints, PDF upload.
7. Docs, diagram, video (3 minutes).
8. Submit by 7 PM India time on Dec 18; confirm it says "Submitted".

## <u>Does this follow the hackathon rules? Checked line by line. Answer: yes, with one gap fixed (bold row).</u>
| Devpost rule | How we meet it |
|---|---|
| Free models only at runtime | Gemini free and Groq free. No billing on any key. |
| At least one human checkpoint | Two, inside the chat. |
| Show reasoning and sources | Quoted clause per term, formula per number, cited norms. |
| No secrets in repo or video | Server-side keys, `.env.example`, final scan, blur the screen during recording. |
| AI use declared | `AI_DISCLOSURE.md`: Claude Code, Gemini, Groq, design skills, tokens per run. |
| No third-party personal data | Public templates and invented offers only. Names and emails stripped. |
| Created during the period | Fresh project. Libraries declared in the README. |
| Free test with no sign-in | Sign-in is optional. |
| English project page, 3-min video with checkpoint, repo, diagram, time-saved report, human judgment section, responsible AI section | All in the docs agent's list. |
| **<u>New gap: judges test from Dec 19 to Jan 8</u>** | <u>Site must stay up. Supabase free projects pause after about a week idle, so we add a daily keep-alive ping (free). Keep the API keys active. Free quota means the saved-result fallback stays on.</u> |
| Team of 2 to 4 | Teammate joins the Devpost project. |
| Note on free AI privacy | The UI and docs say free tiers may use inputs to improve products. |

## Definition of done (the "goal" I check before I stop)
- Full run works on the live site with no login: paste or PDF, Checkpoint 1, payout chart with formulas, negotiation, Checkpoint 2, exports.
- Math tests pass and the chatbot test list passes (including attack attempts), with honest results in the docs.
- Sign-in, save and delete-my-data work; row-level security tested with two users.
- No secrets in the repo, nothing paid, AI disclosure complete.
- Design audit done; mobile and keyboard work.
- Devpost shows "Submitted".
(If `/goal` exists in your own Claude Code, run it with this list.)

## Cut order if late
Scanned-PDF reading, calendar file, market-norm labels, sign-in polish. Never cut: money math, both chat checkpoints, quotes and formulas, PDF upload, the Devpost documents.
