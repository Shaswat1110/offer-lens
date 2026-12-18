# Notes on lindy.ai (observed 18 Dec 2026)

Used only as a reference for layout, spacing and motion feel. We do not copy its logo, words, fonts, images or code. Offer Lens has its own copy, mark and fonts (Inter + Instrument Serif).

## Look
- Page background: rgb(252,250,245), a warm off-white. Ink: rgb(15,30,46), a deep navy. Body text 16/24, Inter.
- Headline: licensed serif, weight 400, about 72px on desktop (42px on phones), line-height 0.95, letter-spacing about -0.035em. Second line is gold: a vertical gradient (247,184,68) to (198,136,9) clipped to the text.
- Section titles: same serif, 36 to 60px, always a short sentence with a full stop.
- One soft gold-gradient rounded card (radius 20px) holds the prompt box. Shadow: `0 1px 2px rgba(60,40,10,.1), 0 24px 40px -20px rgba(80,50,10,.45)`. The gold glow sits under the card, not around it.
- Primary button: pill (999px), navy fill, off-white text, 14 to 15px, height 40px, padding 0 18px. Shadow is a thin white inner top line plus a navy drop: `inset 0 1px 0 rgba(255,255,255,.16), 0 1px 1px rgba(15,30,46,.2), 0 6px 14px -6px rgba(15,30,46,.5)`.
- Quick chips: white 92% fill, 1px white border, pill, 14px text, 36px high, wrap in 3 rows.
- Trust line under the card: small dot, "$50 in free credits", a star rating.
- Header: fixed, 80px, transparent, logo left, "Log in" text link and a navy pill "Try for free" right. Menu button on phones.

## Section order
1. Hero (prompt card + chips + trust line)
2. Serif italic line above a slow logo marquee (40s loop)
3. "Work that never stops" (use cases)
4. "Three steps" (long section with step visuals)
5. "For people who wear every hat" (audience)
6. "Every role" (role cards)
7. "What I bring" (capabilities)
8. "Always have your back" (trust, safety)
9. Rates (dark brown band)
10. FAQ (details elements)
11. Final call to action, then footer

Section padding: 64 to 112px top and bottom. Content width about 1100px. Cards: radius 20 to 28px, white or tinted, thin border, soft layered shadows.

## Motion
- Transitions: button `transform .15s, background .2s, box-shadow .2s, color .3s`. Chips `transform .2s, box-shadow .2s, background .2s`.
- Hover: buttons and chips lift 1 to 2px and the shadow grows. Press: scale down about 0.97.
- Marquee: `marquee 40s linear infinite`.
- Sections fade and rise as they enter view. Hero text enters in stages: headline, subtext, card, chips.
- FAQ: native `<details>`, plain rows with a plus icon.

## What we took (ideas only)
Cream and navy palette, serif headline with a gold last line, big rounded prompt card with a gold glow, pill buttons with a layered shadow, chip wall, text marquee, a section rhythm of one short serif title plus a calm card grid. All words, the mark, the card contents and the product visuals are our own.
