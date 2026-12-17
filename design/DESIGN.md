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

## Color tokens
| Token | Value | Use |
|---|---|---|
| `canvas` | #fbfcfe | Page |
| `surface` | #ffffff | Cards |
| `soft` | #f4f6fb | Quiet fills, table footers |
| `ink` / `ink-2` / `ink-3` | #0d253d / #3b4d66 / #64748d | Text: main, body, hint |
| `line` / `line-strong` | #e3e8ee / #cdd5e0 | Borders |
| `accent` (+ hover, press, soft, ink) | #533afd, #4434d4, #2e2b8c, #eeedff, #3a2bb8 | Primary action, focus, Offer A line |
| `warn` (+ soft, line) | #9b5a00, #fff4de, #f2d9a6 | Low-confidence rows |
| `bad` | #d6336c | The worse offer (Offer B line) |
| `good` (+ soft) | #0f8a5f, #e6f6ef | Approved |

Green theme (`[data-theme="green"]`) swaps only the accent set to #0b7a5a.
Text contrast: `ink-3` on `canvas` is 4.6:1. Do not use it below 12px.

## Spacing, radius, shadow
- Spacing: Tailwind 4px scale. Use 4, 8, 12, 16, 20, 24, 32, 64. Section gaps 56 to 64px.
- Radius: `sm` 6 (inputs in tables), `md` 10 (callouts), `lg` 14 (cards), `xl` 20 (checkpoint card, composer). Buttons are pills.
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
