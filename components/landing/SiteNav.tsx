"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { onJump } from "./jump";
import { navPill, ring } from "./navStyles";


const COLS = [
  {
    h: "What it reads",
    items: [
      { t: "Preference and participation", b: "Who gets paid first, and twice", to: ["liquidation-preference", "participation"], d: "M4 7h16M4 12h16M4 17h10" },
      { t: "Anti-dilution", b: "What a lower round does", to: ["anti-dilution"], d: "M4 19 12 5l8 14zM12 10v4" },
      { t: "Board and vetoes", b: "Who controls decisions", to: ["board-control", "investor-vetoes"], d: "M5 20v-6a7 7 0 0 1 14 0v6M12 4v3" },
    ],
  },
  {
    h: "What you get",
    items: [
      { t: "Payout chart", b: "Your take at every sale price", to: ["payout-chart"], d: "M4 19V5M4 19h16M8 15l4-5 3 3 5-7" },
      { t: "Negotiation asks", b: "Changes worth asking for", to: ["negotiation-asks"], d: "M4 6h16M4 12h10M4 18h6" },
      { t: "Brief, questions, .ics", b: "For you and your lawyer", to: ["brief-and-files"], d: "M7 3v3M17 3v3M4 8h16M5 5h14v15H5z" },
    ],
  },
];

const LINKS = [
  { t: "How it works", to: ["how-it-works"] },
  { t: "Samples", to: ["samples"] },
  { t: "FAQ", to: ["faq"] },
];
const GITHUB = "https://github.com/Shaswat1110/offer-lens";

const MOBILE = [
  { t: "Payout chart", to: ["payout"] },
  { t: "What it reads", to: ["terms"] },
  { t: "What you get", to: ["what-you-get"] },
  ...LINKS,
];

function Tile({ d }: { d: string }) {
  return (
    <span className="menu-icon grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink">
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
    </span>
  );
}

/** Header navigation: pill hover links, a two-column Product menu (Escape closes, focus returns), and a mobile menu. */
export function SiteNav() {
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const wrap = useRef<HTMLLIElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const mobileId = useId();

  useEffect(() => {
    if (!menu && !mobile) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) trigger.current?.focus();
      else burger.current?.focus();
      setMenu(false);
      setMobile(false);
    };
    const click = (e: MouseEvent) => {
      if (menu && !wrap.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", click);
    };
  }, [menu, mobile]);

  // Close when focus leaves the dropdown by keyboard.
  const onBlur = (e: React.FocusEvent) => {
    if (menu && !wrap.current?.contains(e.relatedTarget as Node | null)) setMenu(false);
  };

  return (
    <>
      <ul className="hidden items-center gap-0.5 lg:flex">
        <li ref={wrap} className="relative" onBlur={onBlur}>
          <button ref={trigger} type="button" className={navPill} aria-expanded={menu} aria-controls={menuId} onClick={() => setMenu((v) => !v)}>
            Product
            <svg aria-hidden viewBox="0 0 20 20" className={`size-3.5 transition-transform duration-200 ${menu ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 5 5 5-5" /></svg>
          </button>
          <div id={menuId} hidden={!menu} className="glass glass-menu absolute left-1/2 top-full z-50 mt-3 w-[560px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-3xl p-5 shadow-float">
            <div className="grid grid-cols-2 gap-6">
              {COLS.map((c) => (
                <div key={c.h}>
                  <p className="mb-2 px-2 font-serif text-lg italic text-ink-2">{c.h}</p>
                  <ul>
                    {c.items.map((it) => (
                      <li key={it.t}>
                        <Link href={`/#${it.to[0]}`} scroll={false} onClick={(e) => { onJump(e, it.to); setMenu(false); }} className={`group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-soft ${ring}`}>
                          <Tile d={it.d} />
                          <span>
                            <span className="block text-sm font-semibold text-ink">{it.t}</span>
                            <span className="block text-[13px] text-ink-3">{it.b}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </li>
        {LINKS.map((l) => (
          <li key={l.t}>
            <Link href={`/#${l.to[0]}`} scroll={false} onClick={(e) => onJump(e, l.to)} className={navPill}>{l.t}</Link>
          </li>
        ))}
        <li>
          <a href={GITHUB} target="_blank" rel="noopener noreferrer" className={navPill}>GitHub<span className="sr-only"> (opens in a new tab)</span></a>
        </li>
      </ul>

      <button ref={burger} type="button" className={`${navPill} !size-11 !justify-center !px-0 lg:hidden`} aria-expanded={mobile} aria-controls={mobileId} aria-label="Menu" onClick={() => setMobile((v) => !v)}>
        <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">{mobile ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
      </button>
      <div id={mobileId} hidden={!mobile} className="absolute inset-x-3 top-full z-50 mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto glass glass-menu rounded-3xl p-3 shadow-float lg:hidden">
        <ul>
          {MOBILE.map((l) => (
            <li key={l.t}>
              <Link href={`/#${l.to[0]}`} scroll={false} onClick={(e) => { onJump(e, l.to); setMobile(false); }} className={`flex min-h-11 items-center rounded-2xl px-4 text-base font-medium text-ink hover:bg-soft ${ring}`}>{l.t}</Link>
            </li>
          ))}
          <li>
            <Link href="/history" onClick={() => setMobile(false)} className={`flex min-h-11 items-center rounded-2xl px-4 text-base font-medium text-ink hover:bg-soft ${ring}`}>History</Link>
          </li>
          <li>
            <a href={GITHUB} target="_blank" rel="noopener noreferrer" className={`flex min-h-11 items-center rounded-2xl px-4 text-base font-medium text-ink hover:bg-soft ${ring}`}>GitHub<span className="sr-only"> (opens in a new tab)</span></a>
          </li>
        </ul>
      </div>
    </>
  );
}
