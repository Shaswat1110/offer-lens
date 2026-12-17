# Submission checklist

## Deadlines (use the safest one)

| What | Time |
|---|---|
| **Hard limit** (treat as the real deadline) | **Dec 18, 2026, 5:00 PM Paris = 9:30 PM IST** |
| **Our submit target** | **Dec 18, 2026, 7:00 PM IST** (2.5 hours of buffer) |
| Devpost may show other deadlines | Ignore them. Use the earliest |

Pad your timing. The Devpost page can be slow near the deadline. Do not start submitting at 9:00 PM IST.

## Rules that cause disqualification

- Paid AI used at runtime
- AI use not declared
- Late submission
- **A saved draft is not judged. You must press "Submit" and see the status "Submitted".**

## Devpost items

Tick each when it is done and checked.

### Project page and team
- [ ] Project page text in English (paste from [DEVPOST.md](DEVPOST.md), all `TODO` removed)
- [ ] Team of 2 to 4, all students
- [ ] **Teammate has joined the project on Devpost** (they must accept the invite)
- [ ] Every team member's eligibility details are correct
- [ ] Project is marked for the right challenge (HETIC AI Agents for Founders)

### Video
- [ ] 3 minutes or shorter (check the length: 3:00 max)
- [ ] Shows a **complete run including the human checkpoint** (this script shows both)
- [ ] No keys, passwords or private data on screen
- [ ] Uploaded to YouTube or Vimeo, link opens in a private window while logged out
- [ ] Link added to the Devpost page

### Test link
- [ ] Live Vercel URL works in a private window with **no sign-in**
- [ ] "Try a sample" works end to end (both checkpoints, exports)
- [ ] PDF upload works with a text PDF
- [ ] Saved-result fallback shows a clear label if the free quota is out
- [ ] Mobile view works

### Repo
- [ ] Repository is **public**
- [ ] README has install steps, env vars, run, deploy, and how judges test
- [ ] `.env.example` present with blank values
- [ ] No keys in the code or in the git history (`node scripts/check-compliance.ts`, plus a history search)
- [ ] License added
- [ ] No paid-provider SDK in `package.json`

### Documents
- [ ] Architecture diagram: [ARCHITECTURE.md](ARCHITECTURE.md) and `architecture.png`
- [ ] AI Disclosure Statement: [AI_DISCLOSURE.md](AI_DISCLOSURE.md), every model and tool, role, plan, estimated tokens or calls per run, build tools included (Claude Code and any other you used)
- [ ] Time-Saved Report: [TIME_SAVED.md](TIME_SAVED.md), estimates labeled as estimates, real numbers filled in if you ran the protocol
- [ ] Human Judgment section: [HUMAN_JUDGMENT.md](HUMAN_JUDGMENT.md)
- [ ] Responsible AI section: [RESPONSIBLE_AI.md](RESPONSIBLE_AI.md)
- [ ] Simulation results from a live run: [SIMULATION_RESULTS.md](SIMULATION_RESULTS.md) (or say clearly it was not run)
- [ ] Each of these linked from the Devpost page and the README

### Final checks
- [ ] `npm test` passes
- [ ] `npx tsc --noEmit` passes
- [ ] `node scripts/check-compliance.ts` shows no FAIL
- [ ] Final full run on the **live** site by someone who has not used it
- [ ] Devpost status reads **Submitted** (not "Draft")
- [ ] Screenshot of the "Submitted" status saved

## After submitting: keep it alive (Dec 19 to Jan 8)

Judges test the project from **Dec 19 to Jan 8, 2027**. The site must work the whole time.

- [ ] Vercel project stays deployed. Do not delete it or change the URL
- [ ] Do not push risky changes to the deployed branch during judging
- [ ] Gemini and Groq API keys stay active. Do not rotate them without updating Vercel
- [ ] Supabase free projects pause after about a week idle. The daily keep-alive request is running (check once a day)
- [ ] Check the live link once a day in a private window
- [ ] Billing is still **off** on every account
- [ ] Repo stays public
- [ ] Video link stays public or unlisted

## Suggested timeline (IST)

| When | Do |
|---|---|
| Dec 18, morning | Deploy. Full test run in a private window. Run the simulator against the live site |
| Dec 18, 1 PM to 3 PM | Timed runs for the Time-Saved Report (even 3 runs helps). Fill placeholders |
| Dec 18, 3 PM to 5 PM | Record and upload the video. Run the compliance check |
| Dec 18, 5 PM | Paste the Devpost text. Add links. Confirm teammate joined |
| **Dec 18, by 7 PM** | **Press Submit. Confirm "Submitted"** |
| Dec 18, 9:30 PM | Hard limit. Do not rely on it |
