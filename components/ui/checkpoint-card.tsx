import { Badge } from "./badge";

/** Shell for a step where the chat stops and waits for the founder. */
export function CheckpointCard({
  step, title, status, children, footer,
}: {
  step: number; title: string; status: "waiting" | "approved"; children: React.ReactNode; footer?: React.ReactNode;
}) {
  const waiting = status === "waiting";
  return (
    <section
      aria-label={title}
      data-state={status}
      className="ol-checkpoint rise min-w-0 transition-colors duration-300"
    >
      <header className="ol-checkpoint-head flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${waiting ? "bg-[var(--ol-navy,#0F1E2E)] text-[var(--ol-cream,#FCFAF5)]" : "bg-sage text-white"}`}>
            {waiting ? step : "\u2713"}
          </span>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        </div>
        {waiting ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--ol-gold,#C9A24A)]/60 bg-surface px-3 py-1 text-xs font-medium text-[var(--ol-gold-ink,#7D5F17)]">
            <span aria-hidden className="ol-pause-dot" />
            Waiting for you
          </span>
        ) : (
          <Badge tone="good">Approved</Badge>
        )}
      </header>
      <div className="px-5 py-4">{children}</div>
      {footer && <footer className="ol-checkpoint-foot flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line px-5 py-4">{footer}</footer>}
    </section>
  );
}
