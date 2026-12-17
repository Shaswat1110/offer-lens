const tones = {
  info: "border-line bg-soft text-ink-2",
  warn: "border-warn-line bg-warn-soft text-warn",
  good: "border-transparent bg-good-soft text-good",
};
export function Callout({ tone = "info", title, children }: { tone?: keyof typeof tones; title?: string; children: React.ReactNode }) {
  return (
    <div role="note" className={`rounded-md border px-4 py-3 text-sm leading-relaxed ${tones[tone]}`}>
      {title && <p className="mb-0.5 font-medium">{title}</p>}
      {children}
    </div>
  );
}
