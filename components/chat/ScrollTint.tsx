"use client";
import { useEffect } from "react";

// Pastel pairs the page background drifts through as you scroll. Stop anywhere and you see the mix for that spot.
const STOPS: { a: [number, number, number]; b: [number, number, number] }[] = [
  { a: [248, 220, 203], b: [233, 237, 222] }, // peach / sage
  { a: [230, 236, 217], b: [246, 225, 207] }, // sage / apricot
  { a: [219, 231, 241], b: [243, 220, 203] }, // blue / peach
  { a: [239, 220, 192], b: [223, 232, 218] }, // sand / sage
  { a: [244, 210, 194], b: [219, 230, 240] }, // rose / blue
];

function mix(p: number, key: "a" | "b") {
  const f = Math.min(Math.max(p, 0), 1) * (STOPS.length - 1);
  const i = Math.min(Math.floor(f), STOPS.length - 2);
  const t = f - i;
  const c = STOPS[i][key].map((v, k) => Math.round(v + (STOPS[i + 1][key][k] - v) * t));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

/** Sets --tint-a and --tint-b on the page from the scroll position. Rendered once, in the layout. */
export function ScrollTint() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      const p = window.scrollY / max;
      root.style.setProperty("--tint-a", mix(p, "a"));
      root.style.setProperty("--tint-b", mix(p, "b"));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
