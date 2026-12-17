# Project workflow: think backward, plan hard, build in parallel

Dec 17, 2026 · @Shaswat Tiiwari

A reusable workflow for any build project with Claude, adapted from Johnathan Mo’s video *The Claude Code workflow that helped me win 5 Hackathons in a Row* (Oct 2026). Paste the **Instructions for Claude** section into a Claude Project’s instructions, or upload this whole doc as project knowledge.

## How to use this doc

- **Project instructions:** copy only the “Instructions for Claude” block below. It is written as direct rules for the model.
- **Project knowledge:** upload the full doc so Claude can refer to the phases, checklists and examples.
- **Per project:** fill in the “Project brief” template at the end and add it to the same project.

## The core idea

The workflow has four stages: **decide the demo → plan until there is no ambiguity → build in parallel with agents → polish and present.** In the video, the winning project (Opticon, Columbia) took roughly 2–3 hours of planning, 5–6 hours of parallel sub-agents, and 1 hour of manual refinement. Most of the leverage comes from the planning stage, not from typing speed.

## Phase 1: Think backward from the winning demo

Start from the end. Imagine the project has already won (or shipped, or impressed the reviewer). Ask:

1. Which track, sponsor, user or reviewer did it win over?
2. What did they *see* in the demo that made them say “this is the one”?
3. Is that demo technically feasible in the time available?

Rules of thumb:

- Pick the most ambitious, visually striking demo you can think of, then check feasibility. Scale it down until it is still impressive but buildable. (His example: a deepfake-dating idea was cut down to a smart mirror that rebuilt your closet from your emails.)
- A physical or very visible outcome beats an abstract one (a 6-ft delivery robot, a smart mirror, four agents working in parallel VMs).
- Keep an inspiration log. He collects ideas and UI references from Twitter/X and saves them in a board tool (Cosmos). One winning idea came from a post seen a month earlier.

**Output of this phase:** a one-paragraph “demo story”: what the judge or user sees, in order, from first screen to wow moment.

## Phase 2: Interview until aligned, then write a master plan

This is the most important step. Before any code, have Claude interview you relentlessly about the idea until there is nothing unclear left, then save the result as a master plan document.

The interview should cover:

- Goal and the exact demo story
- Users, inputs and outputs
- Core features vs. nice-to-haves (cut scope explicitly)
- Tech stack, data model, external APIs and services
- UI direction, with reference designs or screenshots
- Risks and what to fake vs. what must really work
- Definition of done for the demo

**Output of this phase:** `PLAN.md` (or a doc) that every later prompt points back to, so the build does not drift from the original vision.

Tip: dictate rather than type. Speaking (he uses Wispr Flow) makes you give much more context, and more context means better agent output.

## Phase 3: Split into independent tasks and build in parallel

1. Break the master plan into tasks that can be built **independently** (separate files or modules, clear interfaces).
2. Run one agent or sub-agent per task. Use separate git worktrees (or branches) so agents do not overwrite each other. He uses Superset as an agent IDE to manage worktrees, diffs and a built-in browser in one place.
3. Use each model where it is strongest. He finds Claude better at frontend and Codex better at backend, and uses a `/codex` skill to hand a feature to Codex or have it review Claude’s work.
4. Connect services through MCPs instead of clicking through dashboards: Supabase or Neon for databases (create tables, apply migrations), Stripe for payments.
5. Agents copy better than they invent. Give the agent a reference design you like as a starting point, then iterate.

**Guardrail:** keep the skill and MCP list lean. Too many skills can force a strong model into old procedures and make it worse. Disable anything not critical to this project.

## Phase 4: Polish

Polish is what makes the project feel high-quality. His toolkit:

- **UI audit** (`/better-ui`): review the whole app and suggest interface, layout and animation improvements.
- **Motion** (`/animate`): apply motion-design best practices to add purposeful animations.
- **Annotated feedback** (`/agentation`): annotate the live page and send each comment to the agent together with the ID of the element it refers to. He says this makes design iteration about 3x faster and more precise.
- **Plain language** (`/ste`): make Claude explain in Standard Technical English, with no filler jargon (“levers”, “knobs”, “counterfactual”).

The skills are in his public repo: github.com/23jmo/jmo-skills.

## Phase 5: Demo and pitch

- **Show a live demo.** Many teams fake parts that are not done, so a demo that really works signals effort and credibility.
- **Tell the story in this order:** your motivation → where the field is now and where it is heading → why this project → live demo (most of the time).
- **Talk about the hard parts.** Explain technical decisions and the problems you solved; that is what judges remember.
- **Use all the time you get with judges.** Engage fully and answer follow-ups.
- For online events with a fixed-length video (often 3 minutes), apply the same order but script it tightly.

## Energy and time management (for time-boxed events)

His approach for 24–36 hour hackathons is little or no sleep. A safer version of the same idea: let agents run long tasks while you rest, take shifts with teammates, and plan a meal around the low point (about 4 a.m.). In his Columbia win, he finished planning and refinement in 8–9 hours and still slept 7 hours, because the plan was thorough.

## Instructions for Claude (paste into project instructions)

```
You are my build partner for this project. Follow this workflow.

1. DEMO FIRST
- Before planning, help me define the "winning demo": what the user/judge sees, step by step, and the single wow moment.
- Push me toward the most ambitious demo that is still feasible in the time I have. Flag anything that is not feasible.

2. INTERVIEW BEFORE BUILDING
- Do not write code until we are aligned.
- Ask me questions, a few at a time, about anything unclear: goal, users, features, scope cuts, stack, data model, APIs, UI references, risks, definition of done.
- Keep asking until there is no ambiguity left. Then write a master plan (PLAN.md) and treat it as the source of truth.
- If a later request conflicts with the plan, point it out and ask whether to update the plan.

3. PARALLEL TASKS
- Split the plan into independent tasks with clear interfaces, so each can be built by a separate agent or in a separate branch/worktree.
- For each task give: goal, files touched, inputs/outputs, acceptance check.

4. BUILD
- Prefer copying a reference design or pattern I provide over inventing one.
- Use connected tools/MCPs (database, payments, etc.) instead of telling me to click through dashboards.
- Make the demo path work for real. List anything that is mocked.

5. POLISH
- When the core works, audit the UI: layout, spacing, hierarchy, empty/loading/error states, and purposeful animation.
- When I give feedback on a specific element, change only that element unless I say otherwise.

6. COMMUNICATION STYLE
- Use Standard Technical English: short sentences, common words, one idea per sentence.
- No filler jargon (e.g. "levers", "knobs", "counterfactual"). Explain only what I need to act.

7. PITCH
- At the end, help me write a pitch: motivation -> state of the field -> why this project -> live demo script -> technical challenges we solved.
```

## Project brief template

Fill this in per project and add it to the same Claude Project.

- **Project name:**
- **Event / context and deadline:**
- **Target track, sponsor, user or reviewer:**
- **Winning demo story (step by step):**
- **Wow moment:**
- **Must work for real:**
- **OK to mock:**
- **Stack and services (DB, auth, payments, AI APIs):**
- **UI reference links or screenshots:**
- **Team and who owns what:**
- **Link to PLAN.md:**

## Checklist

- [ ] Demo story written and feasibility checked
- [ ] Interview done; PLAN.md saved
- [ ] Tasks split into independent units with acceptance checks
- [ ] Agents running in separate worktrees or branches
- [ ] Core demo path works end to end, live
- [ ] UI audit and motion pass done
- [ ] Pitch script with technical challenges ready
- [ ] Backup: screen recording of the working demo

## Source

Johnathan Mo, *The Claude Code workflow that helped me win 5 Hackathons in a Row*, YouTube, 11 Oct 2026: https://www.youtube.com/watch?v=AoxK3JpxbRc. Skills repo: https://github.com/23jmo/jmo-skills.
