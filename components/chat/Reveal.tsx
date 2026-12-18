"use client";
import { Fragment, useEffect, useRef, type ElementType, type ReactNode } from "react";

type Props = { children: ReactNode; as?: ElementType; variant?: "up" | "left" | "right" | "scale"; delay?: number; className?: string };

/**
 * Keeps the element's "in" class in step with the scroll position, in both directions: it appears when it
 * reaches three quarters down the screen and leaves again past either edge. `data-from` says which edge,
 * so the exit and the next entrance move the right way. The two sets of lines differ to stop flicker.
 */
function followScroll(el: HTMLElement) {
  function check() {
    const { top, bottom } = el.getBoundingClientRect();
    const h = window.innerHeight;
    const atEnd = window.scrollY + h >= document.documentElement.scrollHeight - 4;
    if (el.classList.contains("in")) {
      const below = top > h * 0.86 && !atEnd;
      const above = bottom < h * 0.06;
      if (below || above) {
        el.dataset.from = above ? "above" : "below";
        el.classList.remove("in");
      }
    } else if ((top <= h * 0.75 || (atEnd && top < h)) && bottom >= h * 0.14) {
      el.classList.add("in");
    } else {
      el.dataset.from = bottom < h * 0.5 ? "above" : "below";
    }
  }
  check();
  window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", check);
  return () => {
    window.removeEventListener("scroll", check);
    window.removeEventListener("resize", check);
  };
}

/**
 * Fades and slides its content in when it scrolls into view. Content is visible without JavaScript:
 * the hidden state is only added after mount. It replays every time the element comes back into view.
 */
export function Reveal({ children, as: Tag = "div", variant = "up", delay = 0, className = "" }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.add("rv");
    el.dataset.rv = variant;
    el.style.setProperty("--rd", `${delay}ms`);
    return followScroll(el);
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
    if (!el) return;
    el.dataset.pending = "1";
    el.querySelectorAll<HTMLElement>(".wm").forEach((w) => w.classList.add("pending"));
    return followScroll(el);
  }, []);
  let i = 0;
  return (
    <Tag ref={ref} id={id} className={className}>
      {parts.map((p, pi) => {
        const text = typeof p === "string" ? p : p.text;
        const cls = typeof p === "string" ? "" : p.className;
        return text.split(" ").filter(Boolean).map((w) => (
          <Fragment key={`${pi}-${i}`}>
            <span className="wm" data-i={i++}>
              <span className={cls}>{w}</span>
            </span>{" "}
          </Fragment>
        ));
      })}
    </Tag>
  );
}
