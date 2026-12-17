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
      className={`rise min-w-0 rounded-xl border bg-surface shadow-float transition-colors duration-300 ${waiting ? "border-accent/40" : "border-line"}`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${waiting ? "bg-accent text-white pulse-ring" : "bg-good text-white"}`}>
            {waiting ? step : "\u2713"}
          </span>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        </div>
        {waiting ? <Badge tone="accent">Waiting for you</Badge> : <Badge tone="good">Approved</Badge>}
      </header>
      <div className="px-5 py-4">{children}</div>
      {footer && <footer className="flex items-center justify-between gap-3 border-t border-line bg-soft/60 px-5 py-3.5 rounded-b-xl">{footer}</footer>}
    </section>
  );
}
