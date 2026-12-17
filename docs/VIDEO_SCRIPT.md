# 3-minute video script

Hard limit: 3:00. Target: 2:50. Speak about 140 words per minute, so the voice-over is about 400 words. The script below is about 390.

**Before recording**
- Use the live site in a private window, no sign-in.
- Do a full practice run first. Pick the "bigger valuation, worse deal" sample pair.
- Hide the browser bookmarks, other tabs and the terminal. Never show `.env.local`, keys or the Supabase dashboard.
- Record at 1080p. Zoom the browser to 125% so text is readable.
- If the free quota is out, the sample shows a "saved result" label. Say so on camera. Do not hide it.
- Have a backup screen recording of the working demo.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00 to 0:20 **Motivation** | Face or title card "Offer Lens". Then a term sheet page full of legal text, zoom on "2x participating". | "A founder gets an offer: ten million dollars. It sounds great. But buried on page six is a 2x participating preference. Most first-time founders miss it. A lawyer takes days and costs money. We built Offer Lens for the first night." |
| 0:20 to 0:40 **State of the field** | Simple slide: three points (AI reads documents well / AI does math badly / founders must decide). | "AI is good at reading long documents. It is bad at arithmetic and it can be wrong. And the person who signs must stay in charge. So we split the work. The AI reads and explains. Code does the math. The founder decides." |
| 0:40 to 0:55 **Why this project** | Architecture diagram (`docs/architecture.png`), colour key visible. Point at the two green checkpoints. | "Here is the pipeline. Orange steps are AI. Blue steps are code. Green steps are the founder. The order is fixed in code, and the AI cannot skip a checkpoint. It runs on free models only." |
| 0:55 to 1:15 **Live demo: input** | Home chat box. Click "Try a sample". Show the extraction appearing. | "No sign-in. I click a sample offer. In seconds, the AI pulls out each term, and next to every one, the exact sentence it came from." |
| 1:15 to 1:40 **Checkpoint 1** | Checkpoint card. Highlight an amber low-confidence row. Edit one value. Press Approve. | "The chat now stops. This is Checkpoint 1. This term is amber, so the model was unsure. I read the quote, fix the number, and approve. Nothing is calculated until I do. Every edit goes into the decision log." |
| 1:40 to 2:10 **Payout and compare** | Payout chart drawing in. Click "Show formula" on one number. Show the comparison with the second offer and the crossover point. | "Now code, not AI, computes what I actually receive at each sale price. I can open any formula. Here is the surprise: the offer with the higher valuation pays me less unless the company sells above this line. The headline number was misleading." |
| 2:10 to 2:35 **Negotiation and Checkpoint 2** | Negotiation guide with must-have / nice-to-have / can-give-up. Set priorities. Press Approve at Checkpoint 2. | "The solver ranks which terms change my payout most. Dropping the participation clause is the biggest win. Checkpoint 2: I set my priorities and approve the asks. The agent stops again until I decide." |
| 2:35 to 2:45 **Exports** | Download brief, lawyer questions, `.ics`. | "I get a negotiation brief, questions for my lawyer, and a calendar reminder for the expiry. Files only. The app sends nothing." |
| 2:45 to 3:00 **Hard parts solved and close** | Split screen: simulation results table, then the live URL and repo. | "Hard parts: exact math outside the model, quotes on every term, a test with a hidden prompt-injection, and staying within free tiers. Estimated time saved: hours down to minutes. Try it, no sign-in. Offer Lens." |

## Notes

- **Numbers.** Do not say "measured" for any time-saved figure unless `docs/TIME_SAVED.md` has real timed runs. Say "estimated" otherwise. Replace the closing line with real figures if you have them.
- **Required by the rules.** The video must show a full run including the human checkpoint. This script shows both checkpoints.
- **Cut order if over 3:00.** Shorten the "state of the field" part first. Then the exports. Never cut either checkpoint.
- **Teammate.** A teammate can record the voice-over or proofread this script. They must be added to the Devpost project.
- **Upload.** YouTube or Vimeo, public or unlisted, link works while logged out.
