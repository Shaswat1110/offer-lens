"use client";
import { useSyncExternalStore } from "react";

const RM = "(prefers-reduced-motion: reduce)";
const sub = (cb: () => void) => {
  const m = matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

function wave(i: number, v: number, n: number, w: number, h: number) {
  const base = ((i + 1) / (n + 1)) * h;
  const pts = Array.from({ length: 8 }, (_, k) => {
    const x = (k / 7) * w;
    const y = base + Math.sin(k * 0.9 + i * 0.7 + v * 2.1) * (26 + (i % 4) * 9) + Math.cos(k * 0.5 + v * 1.3) * 14;
    return [x, y] as const;
  });
  let d = `M${pts[0][0]} ${pts[0][1].toFixed(0)}`;
  for (let k = 1; k < pts.length; k++) {
    const [px, py] = pts[k - 1];
    const [x, y] = pts[k];
    const cx = (px + x) / 2;
    d += `C${cx.toFixed(0)} ${py.toFixed(0)} ${cx.toFixed(0)} ${y.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`;
  }
  return d;
}

/** Strings of line that slowly wave. Decorative. Colour comes from the parent's text colour. */
export function FlowLines({ count = 9, className = "", height = 600 }: { count?: number; className?: string; height?: number }) {
  const still = useSyncExternalStore(sub, () => matchMedia(RM).matches, () => false);
  const w = 1440;
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" fill="none" className={`flow-lines pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const a = wave(i, 0, count, w, height);
        const b = wave(i, 1, count, w, height);
        const c = wave(i, 2, count, w, height);
        return (
          <path key={i} d={a} stroke="currentColor" strokeWidth={i % 3 === 0 ? 1.6 : 1} strokeOpacity={i % 3 === 0 ? 0.7 : 0.4}>
            {!still && <animate attributeName="d" dur={`${16 + (i % 5) * 3}s`} begin={`-${i * 2.3}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;0.33;0.66;1" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1" values={`${a};${b};${c};${a}`} />}
          </path>
        );
      })}
    </svg>
  );
}
