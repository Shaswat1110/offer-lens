"use client";
import { usePrefs } from "./usePrefs";
import { Chip } from "./ui";

export function PreferenceChips() {
  const [p, set] = usePrefs();
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2" role="group" aria-label="Answer style">
      <div className="flex items-center gap-2" role="group" aria-label="Length">
        <Chip pressed={p.length === "short"} onClick={() => set({ length: "short" })}>Short</Chip>
        <Chip pressed={p.length === "detailed"} onClick={() => set({ length: "detailed" })}>Detailed</Chip>
      </div>
      <div className="flex items-center gap-2" role="group" aria-label="Tone">
        <Chip pressed={p.tone === "plain"} onClick={() => set({ tone: "plain" })}>Plain</Chip>
        <Chip pressed={p.tone === "formal"} onClick={() => set({ tone: "formal" })}>Formal</Chip>
      </div>
    </div>
  );
}
