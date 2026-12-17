"use client";
import { Fragment, useEffect, useRef, type ElementType, type ReactNode } from "react";

type Props = { children: ReactNode; as?: ElementType; variant?: "up" | "left" | "right" | "scale"; delay?: number; className?: string };

/**
 * Fades and slides its content in when it scrolls into view. Content is visible without JavaScript:
 * the hidden state is only added after mount, and only when the element starts below the fold.
 */
export function Reveal({ children, as: Tag = "div", variant = "up", delay = 0, className = "" }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.classList.add("rv");
    el.dataset.rv = variant;
    el.style.setProperty("--rd", `${delay}ms`);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          requestAnimationFrame(() => el.classList.add("in"));
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [variant, delay]);
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}

type Part = string | { text: string; className: string };

/** Headline whose words rise out of a mask when it scrolls into view. */
export function RevealWords({ parts, as: Tag = "h2", className = "", id }: { parts: Part[]; as?: ElementType; className?: string; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.dataset.pending = "1";
    el.querySelectorAll<HTMLElement>(".wm").forEach((w) => w.classList.add("pending"));
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  let i = 0;
  return (
    <Tag ref={ref} id={id} className={className}>
      {parts.map((p, pi) => {
        const text = typeof p === "string" ? p : p.text;
        const cls = typeof p === "string" ? "" : p.className;
        return text.split(" ").filter(Boolean).map((w) => (
          <Fragment key={`${pi}-${i}`}>
            <span className={`wm ${cls}`} style={{ ["--rd" as string]: `${i++ * 70}ms` }}>
              <span>{w}</span>
            </span>{" "}
          </Fragment>
        ));
      })}
    </Tag>
  );
}
