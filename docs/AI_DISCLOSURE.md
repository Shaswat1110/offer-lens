# AI Disclosure Statement

| Tool or model | Provider | Role | Plan | Estimated use per run |
|---|---|---|---|---|
| Claude Code | Anthropic | Build tool: wrote most of the code, tests and documents, directed and reviewed by the team | Paid subscription, build time only, not used at runtime | n/a |
| Gemini (free API), model `gemini-3.5-flash-lite` (set `GEMINI_MODEL` to change) | Google | Runtime: term extraction, founder chat | Free tier ("Free of charge" input and output on Google's pricing page; no billing on the key) | **Measured 2026-12-17** (10 live extractions, 3 chat answers; method in docs/TIME_SAVED.md): extraction 668 to 967 tokens in and 530 to 806 out per call (mean about 780 in / 620 out). Chat about 2,350 in and 139 to 163 out per answer. Earlier estimates (1,800 in / 900 out; 2,400 in) were too high for extraction and about right for chat input. Gemini output counts exclude hidden reasoning tokens, if any. Exact free RPM/RPD per model are shown only in the AI Studio dashboard, not in the public docs (checked 2026-12-17). |
| Groq (free API), open-weight model `openai/gpt-oss-120b` (set `GROQ_MODEL` to change) | Groq | Runtime: automatic backup when Gemini returns 429/5xx | Free tier. Published base limits for this model (2026-12-17): 10 requests/min, 100 requests/day, 8,000 tokens/min, 200,000 tokens/day. | Same calls as for Gemini. Measured on one Groq extraction: 668 in / 530 out (about 1,200 tokens), so one extraction fits the 8,000 tokens/min cap and several fit per minute. Chat answers (about 2,500 tokens each) fit about 3 per minute. If the cap is hit, the app shows a saved result for sample documents. Only one Groq call was measured. |
| Claude design skills (frontend-design, design-taste, animate, better-ui, 21st and design-references reading) | Anthropic and community plugins | Build tool: guidance for the look of the site. No image-generation tool was used: all art (contour lines, paper folds, grain) is hand-built SVG and CSS in `public/art` and `components/chat/PaperFolds.tsx`. Nothing runs at runtime | Build time only | n/a |
| Demo video: Claude Code, Playwright and Whisper (open-weight, `base.en`, run locally) | Anthropic; Microsoft; OpenAI | Build tool: Claude Code wrote the script, drove a real browser through the live site to record it, and edited the video. Whisper timed the captions. The voiceover is by Shaswat Tiwari, in their own voice. It is not an AI voice. The run is real: only the wait for one AI answer was shortened | Free tools, plus the Claude Code subscription above. Not used at runtime | n/a |
| Supabase | Supabase | Optional sign-in and saved offers (no AI) | Free tier | n/a |

Design notes: layout and motion patterns are inspired by lindy.ai. No assets or text were copied.

Libraries: Next.js, React, Tailwind CSS, Recharts, Zod, Supabase client, pdf.js, mammoth, read-excel-file, Vitest (all open source).
The agent uses no paid model at runtime. A typed offer can reach the opinion and the chart with no AI call at all.

## How the runtime AI is used 

- All model calls go through `lib/llm.ts` (plain `fetch`, server side). Keys are read from `GEMINI_API_KEY` and `GROQ_API_KEY`. With no key the API returns a clear error or a labeled saved result.
- Order: Gemini first, then Groq on 429, 5xx, timeout or invalid output. The response says which model answered.
- The model only reads text and explains. It never calculates money; all numbers come from code.
- Before text is sent, `lib/privacy.ts` removes emails, phone numbers, ID numbers and obvious personal names (rule-based, not perfect).
- Free tiers may use inputs to improve products (Google says this on its pricing page). Do not paste confidential documents.
- Saved results in `data/saved/` were captured on 2026-12-17 from live Gemini output on the invented sample texts (two empty fields in the injection sample were set to null by hand). They are shown with `source: "saved"`, not as live.
