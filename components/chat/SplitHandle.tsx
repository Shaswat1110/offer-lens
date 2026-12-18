"use client";
import { useState, type RefObject } from "react";

const KEY = "offerlens.panel";
const MIN = 28;
const MAX = 65;
export const DEFAULT_WIDTH = 44;
const clamp = (n: number) => Math.min(MAX, Math.max(MIN, Math.round(n * 10) / 10));

export function loadWidth(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return n ? clamp(n) : DEFAULT_WIDTH;
  } catch {
    return DEFAULT_WIDTH;
  }
}

/** Draggable divider between the chat and the side panel. Arrow keys work too. Double-click resets it. */
export function SplitHandle({ box, width, onWidth }: { box: RefObject<HTMLDivElement | null>; width: number; onWidth: (pct: number) => void }) {
  const [drag, setDrag] = useState(false);
  const set = (n: number) => {
    const v = clamp(n);
    onWidth(v);
    try {
      localStorage.setItem(KEY, String(v));
    } catch {
      /* storage blocked: the width lasts for this visit */
    }
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the side panel"
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      aria-valuenow={Math.round(width)}
      tabIndex={0}
      title="Drag to resize. Double-click to reset."
      data-drag={drag}
      className="ol-split-handle hidden md:block"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(true);
      }}
      onPointerMove={(e) => {
        const r = drag ? box.current?.getBoundingClientRect() : null;
        if (r) set(((r.right - e.clientX) / r.width) * 100);
      }}
      onPointerUp={() => setDrag(false)}
      onPointerCancel={() => setDrag(false)}
      onDoubleClick={() => set(DEFAULT_WIDTH)}
      onKeyDown={(e) => {
        const step = e.key === "ArrowLeft" ? 3 : e.key === "ArrowRight" ? -3 : 0;
        if (step) set(width + step);
        else if (e.key === "Home") set(MAX);
        else if (e.key === "End") set(MIN);
        else return;
        e.preventDefault();
      }}
    />
  );
}
