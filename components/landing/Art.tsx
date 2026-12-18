"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Wraps decorative art. Sets data-paused while it is off-screen so its CSS animations stop. */
export function ArtLayer({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} aria-hidden data-paused={paused} className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      {children}
    </div>
  );
}

function Contours({ rows = 7, className = "" }: { rows?: number; className?: string }) {
  return (
    <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className={`contour-flow absolute inset-0 size-full ${className}`} fill="none" stroke="#c99a3a" strokeWidth="1.1">
      {Array.from({ length: rows }, (_, i) => (
        <path key={i} d={`M-50 ${80 + i * 52} C 250 ${20 + i * 56}, 480 ${300 + i * 22}, 740 ${160 + i * 46} S 1100 ${100 + i * 50}, 1260 ${210 + i * 40}`} />
      ))}
    </svg>
  );
}

const orbs = {
  a: [
    { c: "orb-gold", s: "-left-24 top-0 size-[420px]", v: { "--dx": "70px", "--dy": "50px" } },
    { c: "orb-navy", s: "-right-20 bottom-0 size-[360px]", v: { "--dx": "-60px", "--dy": "-30px" } },
  ],
  b: [
    { c: "orb-gold", s: "-right-24 top-4 size-[380px]", v: { "--dx": "-70px", "--dy": "40px" } },
    { c: "orb-navy", s: "left-[-120px] bottom-[-60px] size-[320px]", v: { "--dx": "60px", "--dy": "-40px" } },
  ],
  c: [
    { c: "orb-gold", s: "left-1/3 -top-24 size-[460px]", v: { "--dx": "90px", "--dy": "30px" } },
    { c: "orb-navy", s: "-right-24 top-1/2 size-[340px]", v: { "--dx": "-50px", "--dy": "-50px" } },
  ],
} as const;

/** Per-section backdrop: a tinted band, two slow orbs and a thin line of drifting contours. */
export function SectionArt({ variant = "a", band }: { variant?: keyof typeof orbs; band?: string }) {
  return (
    <ArtLayer className={band ?? ""}>
      {orbs[variant].map((o, i) => (
        <div key={i} className={`orb ${o.c} ${o.s}`} style={{ ...o.v, animationDuration: `${24 + i * 8}s` } as React.CSSProperties} />
      ))}
      <Contours rows={4} className="opacity-20" />
    </ArtLayer>
  );
}

/** Hero backdrop: dotted grid, big orbs, contour lines, grain, and two floating glass cards. */
export function HeroArt() {
  return (
    <>
      <ArtLayer className="grain-soft">
        <div className="dots absolute inset-0" />
        <div className="orb orb-gold -left-32 top-10 size-[560px]" style={{ ["--dx" as string]: "90px", ["--dy" as string]: "60px" }} />
        <div className="orb orb-gold -right-24 top-40 size-[420px]" style={{ ["--dx" as string]: "-80px", ["--dy" as string]: "-40px", animationDuration: "34s" }} />
        <div className="orb orb-navy left-1/2 top-[55%] size-[480px] -translate-x-1/2" style={{ ["--dx" as string]: "40px", ["--dy" as string]: "-30px", animationDuration: "40s" }} />
        <Contours rows={8} className="opacity-30" />
      </ArtLayer>
      {/* Floating glass cards (large screens only). Pure decoration. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden xl:block">
        <div className="parallax absolute left-[3%] top-[44%] w-56">
          <div className="float-slow glass rounded-2xl p-4 text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">Liquidation preference</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">2x, participating</p>
            <p className="mt-1 border-l-2 border-gold pl-2 text-[11px] italic leading-snug text-ink-3">&ldquo;…with no cap.&rdquo;</p>
          </div>
        </div>
        <div className="parallax absolute right-[3%] top-[52%] w-52" style={{ animationDirection: "reverse" }}>
          <div className="float-slow glass rounded-2xl p-4 text-left" style={{ animationDelay: "-4s" }}>
            <p className="flex items-center gap-2 text-[13px] font-semibold text-ink"><span className="grid size-5 place-items-center rounded-full bg-sage text-[11px] text-white">1</span>Checkpoint 1</p>
            <p className="mt-1.5 text-xs text-ink-2">You approve every term before any math runs.</p>
          </div>
        </div>
      </div>
    </>
  );
}
