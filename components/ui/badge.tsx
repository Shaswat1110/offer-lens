const tones = {
  neutral: "bg-soft text-ink-2 border-line",
  accent: "bg-sage-soft text-sage-ink border-transparent",
  warn: "bg-warn-soft text-warn border-warn-line",
  good: "bg-good-soft text-good border-transparent",
};
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
