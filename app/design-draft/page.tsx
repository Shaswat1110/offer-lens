import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PayoutChart } from "@/components/ui/payout-chart";
import { HeroComposer } from "./hero-composer";
import { LegalFooter, Nav } from "./nav";

const steps = [
  { n: "1", title: "We read the offer", body: "Every term is pulled out with the exact sentence it came from.", you: false },
  { n: "2", title: "You check it", body: "The chat stops. You approve or fix each term. Nothing moves until you do.", you: true },
  { n: "3", title: "See the real deal", body: "Your payout at every sale price, with the formula shown.", you: false },
];

export default function DesignDraftHome() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* soft atmosphere, the only decoration */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px]"
        style={{ background: "radial-gradient(60% 60% at 18% 0%, color-mix(in srgb, var(--accent) 13%, transparent), transparent 70%), radial-gradient(45% 50% at 90% 10%, #ffd9c722, transparent 70%)" }} />
      <Nav current="home" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
        <section className="pb-14 pt-10 text-center sm:pt-16">
          <div className="rise" style={{ ["--i" as string]: 0 }}><Badge tone="accent">For founders reading an investor offer</Badge></div>
          <h1 className="rise mx-auto mt-5 max-w-3xl text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[64px]" style={{ ["--i" as string]: 1 }}>
            A bigger valuation can be <span className="font-serif text-[1.08em] font-normal italic text-accent">a worse deal.</span>
          </h1>
          <p className="rise mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-2" style={{ ["--i" as string]: 2 }}>
            Paste your term sheet. See what you would really take home, before you sign.
          </p>
          <div className="rise mt-9" style={{ ["--i" as string]: 3 }}><HeroComposer /></div>
        </section>

        <section aria-labelledby="chart-h" className="rise pb-16" style={{ ["--i" as string]: 4 }}>
          <Card className="mx-auto max-w-4xl p-5 sm:p-7">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="chart-h" className="text-lg font-semibold tracking-tight text-ink">What you take home</h2>
              <p className="text-sm text-ink-3">Same $2M raise. Offer B has the bigger headline number.</p>
            </div>
            <PayoutChart height={300} />
            <p className="mt-3 rounded-md bg-soft px-4 py-3 text-sm text-ink-2">
              Offer B pays you less in every sale below <strong className="font-semibold text-ink">$84M</strong>. Its 2x participating preference takes $4M first.
            </p>
          </Card>
        </section>

        <section aria-labelledby="steps-h" className="pb-16">
          <h2 id="steps-h" className="sr-only">How it works</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.n} className="rise" style={{ ["--i" as string]: 5 + i }}>
                <div className={`relative h-full rounded-lg border p-5 transition-shadow duration-200 hover:shadow-float ${s.you ? "border-accent/50 bg-accent-soft/60" : "border-line bg-surface"}`}>
                  <div className="flex items-center justify-between">
                    <span className={`grid h-7 w-7 place-items-center rounded-full text-sm font-semibold ${s.you ? "bg-accent text-white" : "bg-soft text-ink-2"}`}>{s.n}</span>
                    {s.you && <Badge tone="accent">You decide</Badge>}
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-label="Trust" className="border-t border-line py-8">
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-ink-3">
            <li>Every number shows its formula</li>
            <li>Every term quotes your document</li>
            <li>Free to use, no sign-in needed</li>
            <li>Nothing is sent to anyone</li>
          </ul>
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
