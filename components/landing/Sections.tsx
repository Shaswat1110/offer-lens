import type { ReactNode } from "react";
import { Reveal, RevealWords } from "@/components/chat/Reveal";
import { LoopVideo } from "./LoopVideo";
import { Marquee } from "./Marquee";
import { Faq, type FaqItem } from "./Faq";
import { ProofChart } from "./ProofChart";
import { SectionArt } from "./Art";
import { ScrollToPrompt } from "./ScrollToPrompt";
import { ApprovePoster, CtaPoster, PayoutPoster, ReadPoster } from "./Posters";

const h2 = "font-serif text-[36px] font-normal leading-[1.1] tracking-[-0.01em] text-ink sm:text-[50px]";
const gold = "gold-text";
const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-8";

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-accent-ink">{children}</p>;
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/** Under the hero: a serif line, then the marquee of what we check. */
export function TrustStrip() {
  return (
    <section aria-label="What Offer Lens checks" className="py-10 sm:py-14">
      <Reveal>
        <p className="mb-6 text-center font-serif text-[24px] italic text-ink-2 sm:text-[28px]">Checked against the documents lawyers use.</p>
        <Marquee />
      </Reveal>
    </section>
  );
}

/** Hero proof: the live payout chart. */
export function ProofBand() {
  return (
    <section id="payout" aria-labelledby="proof-h" className="scroll-mt-8 sm:scroll-mt-3 py-16 sm:py-24 relative isolate">
      <SectionArt variant="a" band="band-gold" />
      <div className={`${wrap} grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center`}>
        <div>
          <Eyebrow>The proof</Eyebrow>
          <RevealWords id="proof-h" className={h2} parts={["A bigger valuation.", { text: "A smaller payout.", className: gold }]} />
          <Reveal delay={250}>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink-2">
              Both offers raise $2M. Offer A values your company higher ($10M against $8M), but it comes with a 2x participating preference: the investor takes back double their money first, then shares in what is left. So in any sale up to $100M, you keep less with Offer A.
            </p>
          </Reveal>
        </div>
        <Reveal variant="right" delay={120}>
          <div id="payout-chart" className="scroll-mt-20 rounded-[28px] border border-line bg-surface p-4 shadow-float sm:p-6">
            <ProofChart />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const DOES = [
  { t: "Reads the fine print", b: "Paste text or attach a PDF, Word, Excel or CSV file. Every term is pulled out with the sentence it came from.", d: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" },
  { t: "Stops for your decision", b: "Two checkpoints. The chat pauses until you approve or fix each term. Nothing is calculated before that.", d: "M5 12.5l4.5 4.5L19 7.5" },
  { t: "Shows what you keep", b: "Your payout at every sale price, with the formula shown, and a list of what to ask for.", d: "M4 19V5M4 19h16M8 15l4-5 3 3 5-7" },
];

export function WhatItDoes() {
  return (
    <section aria-labelledby="does-h" className="py-16 sm:py-24 relative isolate">
      <SectionArt variant="b" />
      <div className={wrap}>
        <RevealWords id="does-h" className={`${h2} max-w-3xl`} parts={["It reads the term sheet", { text: "so you can decide.", className: gold }]} />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {DOES.map((c, i) => (
            <li key={c.t}>
              <Reveal delay={i * 100} className="h-full">
                <div className="land-card h-full p-7">
                  <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent-ink"><Icon d={c.d} /></span>
                  <h3 className="mt-6 text-xl font-semibold tracking-[-0.01em] text-ink">{c.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{c.b}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const STEPS = [
  { n: "1", t: "It reads the offer", b: "Terms come out with the exact quote behind each one.", name: "step-read", poster: <ReadPoster />, label: "A term sheet with one line highlighted and its extracted term" },
  { n: "2", t: "You approve", b: "Checkpoint 1: you confirm or correct every term. Low confidence rows turn amber.", name: "step-approve", poster: <ApprovePoster />, label: "A checkpoint card waiting for approval" },
  { n: "3", t: "You see the real deal", b: "Your payout at every sale price, plus what to ask for. Checkpoint 2 lets you pick your asks.", name: "step-payout", poster: <PayoutPoster />, label: "Two payout lines crossing" },
];

export function ThreeSteps() {
  return (
    <section id="how-it-works" aria-labelledby="steps-h" className="scroll-mt-8 sm:scroll-mt-3 py-16 sm:py-24 relative isolate">
      <SectionArt variant="c" band="band-sage" />
      <div className={wrap}>
        <RevealWords id="steps-h" className={`${h2} max-w-3xl`} parts={["Three steps,", { text: "two of them yours.", className: gold }]} />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.n}>
              <Reveal delay={i * 120} className="h-full">
                <div className="land-card flex h-full flex-col overflow-hidden">
                  <LoopVideo name={s.name} poster={s.poster} label={s.label} />
                  <div className="p-6 pt-5">
                    <p className="text-sm font-medium text-ink-3">Step {s.n}</p>
                    <h3 className="mt-1 text-xl font-semibold tracking-[-0.01em] text-ink">{s.t}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{s.b}</p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const WHO = [
  { t: "First-time founders", b: "A first term sheet reads like another language. This one explains each term in plain words." },
  { t: "Solo founders", b: "No partner to check your reading. You get a second pair of eyes, with the quotes to prove it." },
  { t: "Founders with two offers", b: "Put both on one chart and see where the higher valuation stops being the better deal." },
  { t: "Anyone short on time", b: "Get the questions to bring to your lawyer before the call, not after the bill." },
];

export function WhoFor() {
  return (
    <section aria-labelledby="who-h" className="py-16 sm:py-24 relative isolate">
      <SectionArt variant="b" />
      <div className={`${wrap} grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}>
        <RevealWords id="who-h" className={h2} parts={["For founders who", { text: "sign once.", className: gold }]} />
        <ul className="grid gap-4 sm:grid-cols-2">
          {WHO.map((w, i) => (
            <li key={w.t}>
              <Reveal delay={i * 80} className="h-full">
                <div className="land-card h-full p-6">
                  <h3 className="text-lg font-semibold text-ink">{w.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{w.b}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const TERMS = [
  { id: "liquidation-preference", t: "Liquidation preference", b: "How much the investor takes back first. 1x is common. 2x or 3x costs you.", d: "M4 7h16M4 12h16M4 17h10" },
  { id: "participation", t: "Participation", b: "Whether the investor also shares in what is left. “Participating” means they get paid twice.", d: "M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5" },
  { id: "anti-dilution", t: "Anti-dilution", b: "What happens to the investor’s share if you later raise at a lower price.", d: "M4 19 12 5l8 14zM12 10v4" },
  { id: "board-control", t: "Board control", b: "Who sits on the board, and who holds the deciding seat.", d: "M5 20v-6a7 7 0 0 1 14 0v6M12 4v3" },
  { id: "investor-vetoes", t: "Investor vetoes", b: "The decisions you cannot make without the investor’s yes.", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 6l12 12" },
  { id: "option-pool", t: "Option pool", b: "How much stock is set aside for hires, and whether it comes out of your share.", d: "M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z" },
];

export function WhatItFinds() {
  return (
    <section id="terms" aria-labelledby="finds-h" className="scroll-mt-8 sm:scroll-mt-3 py-16 sm:py-24 relative isolate">
      <SectionArt variant="a" band="band-sky" />
      <div className={wrap}>
        <RevealWords id="finds-h" className={`${h2} max-w-3xl`} parts={["The six terms that", { text: "move your money.", className: gold }]} />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TERMS.map((c, i) => (
            <li key={c.t} id={c.id} className="scroll-mt-20">
              <Reveal delay={(i % 3) * 90} className="h-full">
                <div className="spot-target land-card h-full p-6">
                  <span className="grid size-10 place-items-center rounded-full bg-soft text-ink"><Icon d={c.d} /></span>
                  <h3 className="mt-5 text-lg font-semibold text-ink">{c.t}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{c.b}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const GET = [
  { id: "your-payout", t: "A payout chart", b: "What you take home at every sale price. Two offers on one chart if you have two.", d: "M4 19V5M4 19h16M8 15l4-5 3 3 5-7" },
  { id: "negotiation-asks", t: "Negotiation asks", b: "Specific changes to ask for, each with the dollar effect, so you know which ones matter.", d: "M4 6h16M4 12h10M4 18h6M17 14l3 3-3 3" },
  { id: "brief-and-files", t: "A brief, lawyer questions and a calendar file", b: "A one-page summary, the questions to bring to your lawyer, and an .ics file with the dates that matter.", d: "M7 3v3M17 3v3M4 8h16M5 5h14v15H5zM9 13h6" },
];

export function WhatYouGet() {
  return (
    <section id="what-you-get" aria-labelledby="get-h" className="scroll-mt-8 sm:scroll-mt-3 py-16 sm:py-24 relative isolate">
      <SectionArt variant="c" band="band-gold" />
      <div className={wrap}>
        <RevealWords id="get-h" className={`${h2} max-w-3xl`} parts={["What you", { text: "walk away with.", className: gold }]} />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {GET.map((c, i) => (
            <li key={c.t} id={c.id} className="scroll-mt-20">
              <Reveal delay={i * 100} className="h-full">
                <div className="spot-target land-card gold-wash h-full p-7">
                  <span className="grid size-11 place-items-center rounded-full bg-ink text-canvas"><Icon d={c.d} /></span>
                  <h3 className="mt-6 text-xl font-semibold tracking-[-0.01em] text-ink">{c.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{c.b}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const QUOTES = [
  { sample: "Northwind term sheet", pre: "…preferred holders participate with common stock on an as-converted basis, ", risky: "with no cap.", post: "", note: "Participation with no cap: the investor is paid twice, with no limit." },
  { sample: "Ratchet term sheet", pre: "Anti-dilution protection: ", risky: "full ratchet.", post: "", note: "A lower later round resets the investor’s price all the way down. Founders pay for it." },
  { sample: "Board and vetoes term sheet", pre: "", risky: "Charter changes and any sale of the Company require the Investor’s consent.", post: "", note: "A veto over a sale means the investor can block an exit you want." },
];

/** Real clauses from our invented sample term sheets. No people, no reviews. */
export function SampleClauses() {
  return (
    <section id="samples" aria-labelledby="samples-h" className="relative isolate scroll-mt-8 sm:scroll-mt-3 py-16 sm:py-24">
      <SectionArt variant="c" band="band-sky" />
      <div className={wrap}>
        <RevealWords id="samples-h" className={`${h2} max-w-3xl`} parts={["The clause that", { text: "costs you.", className: gold }]} />
        <Reveal delay={150}><p className="mt-4 max-w-xl text-base text-ink-2">Three lines from our sample term sheets. Offer Lens finds each one, quotes it, and tells you what it does.</p></Reveal>
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {QUOTES.map((q, i) => (
            <li key={q.sample}>
              <Reveal delay={i * 100} className="h-full">
                <figure className="land-card flex h-full flex-col p-7">
                  <blockquote className="font-serif text-[24px] leading-[1.25] tracking-[-0.005em] text-ink">
                    &ldquo;{q.pre}<span className="underline decoration-gold decoration-[3px] underline-offset-[6px]">{q.risky}</span>{q.post}&rdquo;
                  </blockquote>
                  <p className="mt-4 flex-1 text-[15px] leading-relaxed text-ink-2">{q.note}</p>
                  <figcaption className="mt-5 flex items-center gap-2 text-sm text-ink-3">
                    <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn">Invented sample</span>
                    {q.sample}
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const SAFE = [
  { t: "A human decides", b: "The AI proposes. You approve at two checkpoints. It never signs, sends or negotiates for you." },
  { t: "A quote for every term", b: "Each term links back to the sentence in your document. If it cannot find one, it says so." },
  { t: "Plain privacy note", b: "Names and emails are removed by rules before the AI sees your text. Rules can miss a name, so use made-up or non-confidential documents. Free AI tiers may use inputs to improve their products." },
];

export function TrustSafety() {
  return (
    <section aria-labelledby="safe-h" className="py-16 sm:py-24 relative isolate">
      <SectionArt variant="b" band="band-sage" />
      <div className={wrap}>
        <RevealWords id="safe-h" className={`${h2} max-w-3xl`} parts={["You stay in", { text: "charge.", className: gold }]} />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {SAFE.map((c, i) => (
            <li key={c.t}>
              <Reveal delay={i * 100} className="h-full">
                <div className="land-card h-full p-7">
                  <span className="grid size-11 place-items-center rounded-full bg-sage-soft text-sage-ink"><Icon d="M12 3 5 5.8v5.6c0 4.3 2.9 7.7 7 9.6 4.1-1.9 7-5.3 7-9.6V5.8L12 3zM9 12l2.2 2.2L15.5 10" /></span>
                  <h3 className="mt-6 text-xl font-semibold tracking-[-0.01em] text-ink">{c.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{c.b}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const FREE = ["Unlimited term sheets", "No sign-in needed", "PDF, Word, Excel, CSV and text", "Brief, lawyer questions and .ics files", "Your offers stay in your browser"];

export function FreeCard() {
  return (
    <section aria-labelledby="free-h" className="py-16 sm:py-24">
      <div className={wrap}>
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-12 text-canvas sm:px-14 sm:py-16">
            <div aria-hidden className="glow-breathe pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full opacity-40" style={{ background: "radial-gradient(closest-side, var(--gold), transparent)" }} />
            <div className="relative grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
              <div>
                <h2 id="free-h" className="font-serif text-[36px] font-normal leading-[1.1] tracking-[-0.01em] sm:text-[50px]">
                  Free for <span className="gold-text-light">founders.</span>
                </h2>
                <p className="mt-4 max-w-sm text-base leading-relaxed text-canvas/80">It runs on free AI tiers, so it costs you nothing. It can be slow when many people use it.</p>
              </div>
              <ul className="space-y-3">
                {FREE.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[15px] text-canvas/90">
                    <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-[#f1c35e]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m4.5 10.5 3.5 3.5 7.5-8" /></svg>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const FAQS: FaqItem[] = [
  { q: "Is it really free?", a: "Yes. Offer Lens runs on free AI tiers and costs you nothing. When many people use it at once, answers can be slower." },
  { q: "Do I need to sign in?", a: "No. Your offers stay in this browser. You can sign in to keep them across devices, and you can delete any offer from History." },
  { q: "Who sees my document?", a: "Names and emails are removed by rules before the AI sees your text. Rules can miss a name, and free AI tiers may use what they receive to improve their products. Use made-up or non-confidential documents." },
  { q: "What if the AI misreads a term?", a: "Every term shows the quote it came from. If the AI is unsure, the row turns amber. You fix it or approve it, and your edits go into a decision log. No payout is calculated until you approve." },
  { q: "Do I need a term sheet file?", a: "No. Type what you know in your own words, for example: they offer $2M at $8M pre-money. The chat names what is missing, asks for it, and then shows the same chart. You can also say you do not know." },
  { q: "What files can I use?", a: "Paste the text, or attach a PDF, Word, Excel, CSV or text file. You can also try the sample term sheet." },
  { q: "Is this legal advice?", a: "No. It is decision support. The lawyer questions it writes are there to help you use your lawyer’s time well." },
  { q: "Does anything go to the investor?", a: "Never. Offer Lens does not send, sign or negotiate anything on your behalf." },
];

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-h" className="scroll-mt-8 sm:scroll-mt-3 py-16 sm:py-24 relative isolate">
      <SectionArt variant="a" />
      <div className={`${wrap} grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}>
        <RevealWords id="faq-h" className={h2} parts={["Questions before you", { text: "start.", className: gold }]} />
        <Reveal><Faq items={FAQS} /></Reveal>
      </div>
    </section>
  );
}

/** Final call to action. Its button scrolls to the prompt box. */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-h" className="px-4 pb-20 pt-8 sm:px-8 sm:pb-28">
      <Reveal>
        <div className="gold-card relative mx-auto max-w-6xl overflow-hidden rounded-[32px] px-6 py-16 text-center sm:py-24">
          <LoopVideo name="cta-loop" poster={<CtaPoster />} className="!absolute inset-0" />
          <div className="relative">
            <h2 id="cta-h" className="mx-auto max-w-2xl font-serif text-[36px] font-normal leading-[1.1] tracking-[-0.01em] text-ink sm:text-[54px]">
              Bring your term sheet. <span className="block">See the real deal.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-base text-ink/80">Free. No sign-in. You approve every step.</p>
            <div className="mt-8"><ScrollToPrompt>Start with my term sheet</ScrollToPrompt></div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
