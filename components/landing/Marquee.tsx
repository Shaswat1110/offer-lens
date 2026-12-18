const ITEMS = ["NVCA model terms", "YC SAFE", "Every term quoted", "Formula on every number", "1x to 3x preferences", "Participating and capped", "Anti-dilution", "Option pool shuffle", "Board seats", "Investor vetoes", "Nothing sent to investors", "No sign-in", "Calendar reminders (.ics)"];

/** A slow text marquee of what we check. Pauses on hover. Wraps into rows under reduced motion. */
export function Marquee() {
  const row = (dup: boolean) => (
    <ul className={`flex shrink-0 gap-3 ${dup ? "marquee-dup" : ""}`} aria-hidden={dup || undefined}>
      {ITEMS.map((t) => (
        <li key={t} className="whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-2 shadow-card">
          {t}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee relative overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" role="region" aria-label="What Offer Lens checks">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
