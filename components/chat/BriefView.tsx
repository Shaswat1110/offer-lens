"use client";
import { VerdictCard } from "./VerdictCard";
import { FIELD_META, formatField, formatMoney } from "@/lib/flow/fields";
import { buildBrief } from "@/lib/flow/brief";
import type { FlowState } from "@/lib/flow/types";
import { DecisionLog } from "./DecisionLog";
import { Tag } from "./ui";

export function downloadBrief(state: FlowState) {
  const url = URL.createObjectURL(new Blob([buildBrief(state)], { type: "text/markdown" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "offer-brief.md";
  a.click();
  URL.revokeObjectURL(url);
}

const TONE = { "must-have": "warn", "nice-to-have": "info", "can-give-up": "neutral" } as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-3">{title}</h3>
      {children}
    </section>
  );
}

/** The brief, shown in the results panel. Download is optional. */
export function BriefView({ state }: { state: FlowState }) {
  const asks = state.asks.filter((a) => a.status !== "dropped");
  const terms = state.terms as Record<string, unknown> | null;
  return (
    <article className="ol-enter space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] text-ink">Your offer brief</h2>
          <p className="mt-1 text-sm text-ink-3">Built from the terms you approved. Decision support, not legal advice.</p>
        </div>
        <button
          type="button"
          onClick={() => downloadBrief(state)}
          className="ol-ghost inline-flex h-10 items-center gap-2 bg-surface px-4 text-sm font-medium text-ink transition-[background-color,transform] hover:bg-soft active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v8m0 0L5 7m3 3 3-3M3 13h10" /></svg>
          Download (optional)
        </button>
      </header>

      <Section title="My opinion">
        <VerdictCard state={state} sources={false} />
      </Section>

      <Section title="Approved terms">
        <dl className="ol-card divide-y divide-line !rounded-[20px]">
          {FIELD_META.map((m) => {
            const v = terms ? terms[m.key] : state.draft[m.key];
            const q = state.extraction?.fields[m.key]?.quote;
            return (
              <div key={m.key} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-4">
                <dt className="text-sm text-ink-2">{m.label}</dt>
                <dd>
                  <span className="text-sm font-semibold text-ink">{formatField(m.kind, v) || "not set"}</span>
                  {q && <p className="ol-quote mt-1 text-xs leading-5 !text-ink-3">&ldquo;{q}&rdquo;</p>}
                </dd>
              </div>
            );
          })}
        </dl>
      </Section>

      {state.payout && (
        <Section title="What you receive at each sale price">
          <ul className="space-y-2 sm:hidden">
            {state.payout.rows.map((r) => (
              <li key={r.exit} className="ol-card !rounded-2xl p-3.5">
                <p className="text-sm font-semibold text-ink">Sale at {formatMoney(r.exit)}</p>
                <dl className="mt-1.5 grid grid-cols-3 gap-2 text-xs">
                  <div><dt className="text-ink-3">You get</dt><dd className="text-sm font-semibold text-ink">{formatMoney(r.founderPayout)}</dd></div>
                  <div><dt className="text-ink-3">Your share</dt><dd className="text-sm font-semibold text-ink">{(r.founderPct * 100).toFixed(0)}%</dd></div>
                  <div><dt className="text-ink-3">Investor</dt><dd className="text-sm font-semibold text-ink">{formatMoney(r.investorPayout)}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <div className="ol-table-wrap hidden overflow-x-auto sm:block">
            <table className="ol-table w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-3">
                  <th scope="col" className="px-4 py-2 font-medium">Sale price</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">Investor</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">Founders and others</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">Share</th>
                </tr>
              </thead>
              <tbody>
                {state.payout.rows.map((r) => (
                  <tr key={r.exit} className="border-b border-line last:border-0">
                    <th scope="row" className="px-4 py-2 text-left font-medium text-ink">{formatMoney(r.exit)}</th>
                    <td className="px-4 py-2 text-right text-ink-2">{formatMoney(r.investorPayout)}</td>
                    <td className="px-4 py-2 text-right font-medium text-ink">{formatMoney(r.founderPayout)}</td>
                    <td className="px-4 py-2 text-right text-ink-2">{(r.founderPct * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <Section title="Your asks">
        <p className="text-sm text-ink-2">Priorities, most important first: {state.priorities.join(", ")}.</p>
        {asks.length ? (
          <ul className="space-y-2">
            {asks.map((a) => (
              <li key={a.id} className="ol-card !rounded-2xl p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink">{a.term}</span>
                  <Tag tone={TONE[a.verdict]}>{a.verdict}</Tag>
                </div>
                <p className="mt-1 text-sm text-ink-2">{a.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-2">No asks selected.</p>
        )}
      </Section>

      <Section title="Decision log">
        <DecisionLog state={state} />
      </Section>
    </article>
  );
}
