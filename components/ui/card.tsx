import type { HTMLAttributes } from "react";

export function Card({ className = "", ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-lg border border-line bg-surface shadow-card ${className}`} {...p} />;
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-xs font-medium uppercase tracking-[0.12em] text-ink-3 ${className}`}>{children}</p>;
}
