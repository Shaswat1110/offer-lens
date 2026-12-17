"use client";
import { useRef } from "react";
import { Logo } from "@/components/chat/AppHeader";

function Ripple({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      className="bx bx-ripple"
      onPointerDown={(e) => {
        const b = ref.current!;
        const r = b.getBoundingClientRect();
        const d = Math.max(r.width, r.height);
        const s = document.createElement("span");
        s.className = "rip";
        s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
        b.appendChild(s);
        setTimeout(() => s.remove(), 700);
      }}
    >
      {children}
    </button>
  );
}

function Magnetic({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      className="bx bx-glow"
      style={{ transition: "transform 200ms cubic-bezier(.22,1,.36,1), box-shadow 300ms" }}
      onPointerMove={(e) => {
        const b = ref.current!;
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      }}
      onPointerLeave={() => ref.current && (ref.current.style.transform = "")}
    >
      {children}
    </button>
  );
}

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 8h10m0 0L9 4m4 4-4 4" /></svg>
);

export default function ButtonShowcase() {
  const items: { name: string; note: string; node: React.ReactNode }[] = [
    { name: "1. Shine sweep (now the default)", note: "A light band crosses the button on hover. It lifts, then sinks when pressed.", node: <button className="btn-fx h-11 rounded-lg bg-accent px-6 text-[15px] font-medium text-white shadow-card">Approve terms</button> },
    { name: "2. Colour wipe", note: "Espresso fills the button from the left on hover.", node: <button className="bx bx-wipe">Download brief</button> },
    { name: "3. Arrow slide", note: "The arrow moves right on hover. Good for next-step buttons.", node: <button className="bx bx-arrow">Continue <Arrow /></button> },
    { name: "4. Glow ring", note: "A soft ring and glow open around the button.", node: <button className="bx bx-glow">Send</button> },
    { name: "5. Press depth", note: "A solid edge under the button. It sinks when clicked, like a real key.", node: <button className="bx bx-press">Try a sample</button> },
    { name: "6. Border fill", note: "Outline button. The tint rises from the bottom on hover.", node: <button className="bx bx-border">Edit terms</button> },
    { name: "7. Click ripple", note: "A ripple spreads from the exact click point.", node: <Ripple>Accept all</Ripple> },
    { name: "8. Magnetic", note: "The button leans toward the pointer. Use once per page, if at all.", node: <Magnetic>Start now</Magnetic> },
    { name: "9. Underline draw", note: "For text links: the line draws in from the left.", node: <button className="bx bx-link">Show formula</button> },
  ];
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8">
      <Logo />
      <h1 className="mt-8 text-4xl font-semibold tracking-[-0.025em] text-ink">Button motion options</h1>
      <p className="mt-2 max-w-xl text-ink-2">Hover, press and click each one. Tell me which to use where. Number 1 is already on every filled button in the app. All of them stop moving when the system asks for reduced motion.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.name} className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <p className="text-sm font-semibold text-ink">{i.name}</p>
            <p className="mt-1 min-h-10 text-sm text-ink-2">{i.note}</p>
            <div className="mt-4">{i.node}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}
