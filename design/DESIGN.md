# Offer Lens design system (draft v1)

Stripe's clarity, Mercury's calm. Light, quiet, one strong accent. Tokens live in `app/globals.css` and the Tailwind theme only.

Draft routes `/design-draft` and `/design-draft/workspace` still exist for reference and are not linked from the app. The real app uses the same tokens and primitives. Charts keep the color-blind safe blue and vermillion pair.

## Rule 1: one primary button per screen
- Home: **Send**. Workspace: **Approve terms**.
- Everything else is a quiet button or a text link (`Try a sample`, `Upload PDF`, `Edit terms`, `Show formula`).
- The workspace message box uses a small round icon button, not a second primary.

## Fonts (next/font in `app/layout.tsx`)
| Role | Font | Use |
|---|---|---|
| UI and headlines | Schibsted Grotesk | All text. Headlines 600 weight, tight tracking (-0.03em). |
| Accent | Instrument Serif italic | One phrase per page, in the hero only. |
| Numbers | Geist Mono | Money, terms, formulas. |

## Color tokens (warm paper palette, v2)
| Token | Value | Use |
|---|---|---|
| `canvas` / `surface` / `soft` / `sand` | #f6f0e6 / #fffbf4 / #efe6d6 / #e6d9c3 | Paper tones: page, cards, quiet fills, bands |
| `ink` / `ink-2` / `ink-3` | #2a1d17 / #5a4a40 / #75655a | Espresso text: main, body, hint (4.9:1 on canvas) |
| `line` / `line-strong` | #e4d8c4 / #cdbda5 | Borders |
| `accent` (+ hover, press, soft, ink) | clay #c2562b, #a84620, #8a3817, #f8e1d3, #9a3e18 | The primary button. Also focus rings and the headline italic. Nothing else is filled clay |
| `sage` (+ soft, ink) | #5c7650, #e2eadb, #3d5632 | Approved and "you decide" states |
| `warn` (+ soft, line) | #86560a, #fbeac6, #e8c986 | Low confidence, warnings |
| `blue` (+ soft, ink) | #3f6c99, #dde8f1, #2d5075 | Second offer in charts, info tags |
| `bad` | #a8341f | Errors |

Chart pair: clay line (solid, round markers) and dusty blue (dashed, hollow markers). Same hue pair as the Okabe-Ito vermillion and blue, and the shapes differ, so color is never the only cue.
White text on clay is 4.5:1.

## Home page art (all original, no stock, no image files except one SVG)
- Contour lines: `public/art/contours.svg` (33KB), drifts slowly (60s). Off for reduced motion.
- Folded paper shapes: `components/chat/PaperFolds.tsx`, SVG, behind the chat box.
- Paper grain: CSS `.grain` (inline SVG noise, multiply).
- Sections each have their own ground: paper (hero), espresso band (proof chart), sand (steps, sage card for the decision step), paper with clay tint fold (checkpoint preview), soft strip (trust), espresso footer.
- Dealt moments: the hero entrance, and the chart and steps starting only when scrolled into view.

## Spacing, radius, shadow
- Spacing: Tailwind 4px scale. Use 4, 8, 12, 16, 20, 24, 32, 64. Section gaps 56 to 64px.
- Radius: soft 8px. `sm` 4, `md` 6, `lg` 8 (buttons, inputs), `xl` 10 (cards), `2xl` 12. Tags and chips are pills.
- Shadow: `card` (1px lift) for cards, `float` (soft blue 8/24) for the composer and checkpoint card. No heavy shadows.

## Motion rules
- One entrance: `.rise` (10px up and fade, 600ms, ease-out `cubic-bezier(.22,1,.36,1)`), staggered 70ms.
- Chart lines draw in over 1.4s (Offer B starts 250ms later).
- Press = scale 0.97. Hover = color only. Hover and press 150ms.
- Checkpoint card: step badge pulses softly while waiting. Turns green with a check when approved.
- Formula panel opens by animating grid rows (300ms).
- Only animate `opacity`, `transform`, and colors.
- `prefers-reduced-motion`: entrances, pulse, spinner and chart drawing are off.

## Button states (`components/ui/button.tsx`)
Default, hover, press, `focus-visible` ring (2px accent, 2px offset), `loading` (spinner, `aria-busy`, text changes to a verb ending "…"), `disabled` with a visible `disabledReason` line (for example "Finish editing first.").

## Components (`components/ui/`)
Button (primary, quiet, link), Card, Eyebrow, Badge (neutral, accent, warn, good), Table (Table, Th, Td, Tr with `flagged`), Tabs, Callout (info, warn, good), ChatMessage, CheckpointCard (shell with step, status, footer), PayoutChart (Recharts, draft numbers only).

## Do
- Show the quote under every extracted term, in italic hint text.
- Highlight low confidence (below 70%) with a warn row and badge.
- Put numbers in the mono font, with units (`$14.0M`).
- Say what happens next in plain words ("I will not run numbers until you approve").
- Keep the legal line in every footer.

## Don't
- No second filled button on a screen.
- No gradients on buttons, no glassmorphism, no emoji, no stock photos.
- No purple-on-black "AI" look. The only decoration is the faint accent glow at the top of the home page.
- No jargon: write "sale price", not "exit"; "your share", not "cap table".
- No animation longer than 1.4s, none that loops except the waiting pulse.

## Open decisions for the owner
1. Indigo (default) or green accent.
2. Keep the serif italic phrase in the hero, or all-sans.
3. Product name (still "Offer Lens").
