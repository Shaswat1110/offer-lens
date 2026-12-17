import type { ReactNode } from "react";

const TOKEN = /(\*\*[^*]+\*\*|\$\d[\d,]*(?:\.\d+)?\s?(?:[MKB]\b)?|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?x\b)/g;

/** Money, percentages and multiples become small mono chips; **bold** works. */
function inline(text: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
    if (i % 2 === 1) return <span key={i} className="whitespace-nowrap rounded-md bg-soft px-1.5 py-0.5 font-mono text-[0.86em] font-medium text-ink">{part.trim()}</span>;
    return part;
  });
}

/** Light formatting for chat text: step pill, paragraphs, bullet lists and number chips. */
export function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim());
  return (
    <div className="space-y-2.5">
      {blocks.map((b, bi) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*(?:[-*\u2022]|\d+\.)\s+/.test(l))) {
          return (
            <ul key={bi} className="space-y-1.5">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2.5"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent/70" /><span>{inline(l.replace(/^\s*(?:[-*\u2022]|\d+\.)\s+/, ""))}</span></li>
              ))}
            </ul>
          );
        }
        const step = /^Checkpoint (\d) of (\d)\.\s*/.exec(b);
        return (
          <p key={bi} className="leading-6">
            {step && <span className="mr-2 inline-flex items-center rounded-full bg-sage-soft px-2 py-0.5 align-middle text-xs font-semibold text-sage-ink">Checkpoint {step[1]} of {step[2]}</span>}
            {lines.map((l, li) => (
              <span key={li}>{li > 0 && <br />}{inline(step && li === 0 ? l.slice(step[0].length) : l)}</span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
