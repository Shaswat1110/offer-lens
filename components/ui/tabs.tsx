"use client";
import { useState } from "react";

export function Tabs({ tabs }: { tabs: { id: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0].id);
  return (
    <div>
      <div role="tablist" className="flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={`relative -mb-px px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent ${
              active === t.id ? "text-ink" : "text-ink-3 hover:text-ink-2"
            }`}
          >
            {t.label}
            <span
              className={`absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent transition-opacity duration-200 ${active === t.id ? "opacity-100" : "opacity-0"}`}
            />
          </button>
        ))}
      </div>
      <div role="tabpanel" className="pt-4">{tabs.find((t) => t.id === active)?.content}</div>
    </div>
  );
}
