// Drawn stand-ins for the loop videos. Pure SVG/CSS, decorative. They stay when a video file is missing.

export function HeroPoster() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="glow-breathe absolute left-1/2 top-[-12%] h-[70%] w-[90%] -translate-x-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, var(--gold-glow), transparent)" }} />
      <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full opacity-[0.35]" fill="none" stroke="#d9a24a" strokeWidth="1.2">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M-50 ${120 + i * 48} C 250 ${40 + i * 52}, 450 ${260 + i * 30}, 700 ${150 + i * 44} S 1100 ${90 + i * 50}, 1260 ${200 + i * 40}`} />
        ))}
      </svg>
    </div>
  );
}

const tile = "relative aspect-[4/3] w-full";

export function ReadPoster() {
  return (
    <div aria-hidden className={`${tile} bg-gradient-to-br from-[#fbf3de] to-[#f1e3bd]`}>
      <div className="absolute left-[10%] top-[12%] w-[70%] rounded-xl bg-white p-4 shadow-card">
        {[90, 70, 84, 40].map((w, i) => (
          <div key={i} className={`mb-2.5 h-2 rounded-full ${i === 1 ? "bg-[#f2cf7a]" : "bg-line"}`} style={{ width: `${w}%` }} />
        ))}
        <div className="h-2 w-[60%] rounded-full bg-line" />
      </div>
      <div className="absolute bottom-[12%] right-[8%] w-[62%] rounded-xl border border-line bg-surface p-3 shadow-float">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">Liquidation preference</p>
        <p className="mt-0.5 text-sm font-semibold text-ink">2x, participating</p>
        <p className="mt-1 border-l-2 border-gold pl-2 text-[11px] italic leading-snug text-ink-3">&ldquo;…participating without a cap.&rdquo;</p>
      </div>
    </div>
  );
}

export function ApprovePoster() {
  return (
    <div aria-hidden className={`${tile} bg-gradient-to-br from-[#e9f0e1] to-[#dbe6d0]`}>
      <div className="absolute inset-x-[8%] top-[10%] rounded-2xl border border-line bg-surface shadow-float">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
            <span className="ol-ring grid size-5 place-items-center rounded-full bg-sage text-[11px] text-white">1</span>
            Checkpoint 1
          </span>
          <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[11px] font-medium text-sage-ink">Waiting for you</span>
        </div>
        <div className="space-y-2 px-4 py-3 text-[12px]">
          <div className="flex justify-between"><span className="font-medium text-ink">Pre-money</span><span className="font-semibold text-ink">$10,000,000</span></div>
          <div className="-mx-2 rounded-lg bg-warn-soft px-2 py-1.5">
            <div className="flex justify-between"><span className="font-medium text-ink">Option pool</span><span className="font-semibold text-ink">15%</span></div>
            <p className="mt-0.5 text-[11px] font-medium text-warn">Check this: 58% sure</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PayoutPoster() {
  return (
    <div aria-hidden className={`${tile} bg-gradient-to-br from-[#e6edf5] to-[#d3e0ee]`}>
      <svg viewBox="0 0 320 240" className="absolute inset-[8%] size-[84%]" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 20V210H300" stroke="#9fb3c8" strokeWidth="1.5" />
        <path pathLength={1} className="draw-in" d="M24 190 C80 150 120 120 170 96 S260 60 296 40" stroke="#3f6c99" strokeWidth="3" strokeDasharray="4 5" style={{ ["--d" as string]: "0.3s" }} />
        <path pathLength={1} className="draw-in" d="M24 205 C90 160 120 150 170 120 S250 96 296 80" stroke="#b8502a" strokeWidth="3" />
        <circle cx="206" cy="94" r="5" fill="#0f1e2e" />
      </svg>
    </div>
  );
}

export function CtaPoster() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="glow-breathe absolute -right-[10%] -top-[30%] size-[70%] rounded-full" style={{ background: "radial-gradient(closest-side, rgb(255 255 255 / .55), transparent)" }} />
      <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full opacity-30" fill="none" stroke="#fff" strokeWidth="1.2">
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M-50 ${60 + i * 50} C 300 ${i * 40}, 600 ${300 - i * 20}, 900 ${120 + i * 30} S 1150 ${100 + i * 20}, 1260 ${160 + i * 30}`} />
        ))}
      </svg>
    </div>
  );
}
