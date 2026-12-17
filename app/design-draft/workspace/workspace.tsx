"use client";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card, Eyebrow } from "@/components/ui/card";
import { ChatMessage } from "@/components/ui/chat-message";
import { CheckpointCard } from "@/components/ui/checkpoint-card";
import { HeroChart } from "@/components/chat/HeroChart";
import { Table, Td, Th, Tr } from "@/components/ui/table";

type Row = { key: string; label: string; value: string; quote: string; confidence: number };
const initial: Row[] = [
  { key: "inv", label: "Investment", value: "$2,000,000", quote: "Investment: $2,000,000 for new preferred shares.", confidence: 0.98 },
  { key: "pre", label: "Pre-money valuation", value: "$14,000,000", quote: "Pre-money valuation: $14,000,000, including a 10% option pool.", confidence: 0.96 },
  { key: "liq", label: "Liquidation preference", value: "2x participating", quote: "Liquidation preference: 2x, participating.", confidence: 0.91 },
  { key: "pool", label: "Option pool", value: "10% (before the deal)", quote: "…including a 10% option pool.", confidence: 0.58 },
  { key: "ad", label: "Anti-dilution", value: "Broad-based", quote: "Anti-dilution: broad-based weighted average.", confidence: 0.94 },
];

export function Workspace() {
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [approved, setApproved] = useState(false);
  const [formula, setFormula] = useState(false);
  const low = rows.filter((r) => r.confidence < 0.7).length;

  function approve() {
    setApproving(true);
    setTimeout(() => { setApproving(false); setApproved(true); setEditing(false); }, 900);
  }

  return (
    <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-5 pb-8 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* LEFT: chat */}
      <section aria-label="Chat" className="flex min-w-0 flex-col gap-5 lg:max-h-[calc(100dvh-110px)] lg:overflow-y-auto lg:pr-2">
        <ChatMessage from="user" index={0}>Here is my Series A term sheet from Northwind Ventures.</ChatMessage>
        <ChatMessage from="assistant" index={1}>
          I found <strong className="font-semibold text-ink">5 terms</strong>. I quoted the sentence behind each one. Please check them. I will not run any numbers until you approve.
        </ChatMessage>

        <CheckpointCard
          step={1} title="Check the terms" status={approved ? "approved" : "waiting"}
          footer={
            approved ? (
              <p className="text-sm text-ink-2">Logged in your decision log.</p>
            ) : (
              <>
                <Button variant="link" onClick={() => setEditing((e) => !e)} disabled={approving}>{editing ? "Done editing" : "Edit terms"}</Button>
                <Button onClick={approve} loading={approving} disabled={editing} disabledReason="Finish editing first.">
                  {approving ? "Approving…" : "Approve terms"}
                </Button>
              </>
            )
          }
        >
          {low > 0 && !approved && (
            <div className="mb-3"><Callout tone="warn" title="1 term needs a closer look">The option pool wording is unclear. Check the quote below.</Callout></div>
          )}
          <Table aria-label="Extracted terms">
            <thead><tr><Th>Term</Th><Th>Value</Th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const flagged = r.confidence < 0.7 && !approved;
                return (
                  <Tr key={r.key} flagged={flagged}>
                    <Td className="w-[38%] text-ink-2">
                      <div className="font-medium text-ink">{r.label}</div>
                      {flagged && <div className="mt-1"><Badge tone="warn">Low confidence · {Math.round(r.confidence * 100)}%</Badge></div>}
                    </Td>
                    <Td>
                      {editing ? (
                        <input
                          aria-label={r.label} value={r.value}
                          onChange={(e) => setRows((rs) => rs.map((x) => (x.key === r.key ? { ...x, value: e.target.value } : x)))}
                          className="h-9 w-full rounded-md border border-line-strong bg-surface px-2.5 font-mono text-[13px] text-ink outline-none transition-shadow focus:border-accent focus:ring-4 focus:ring-accent/15"
                        />
                      ) : (
                        <div className="font-mono text-[13px] font-medium text-ink">{r.value}</div>
                      )}
                      <blockquote className="mt-1.5 border-l-2 border-line-strong pl-2.5 text-[13px] italic leading-snug text-ink-3">“{r.quote}”</blockquote>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </CheckpointCard>

        {approved && (
          <ChatMessage from="assistant" index={0}>
            Thanks. Here is what you would take home. Offer A looks bigger, but it pays you less in most sales. Open the formula to see why.
          </ChatMessage>
        )}

        <form onSubmit={(e) => e.preventDefault()} className="mt-auto flex items-center gap-2 rounded-full border border-line-strong bg-surface py-1.5 pl-4 pr-1.5 shadow-card transition-shadow focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
          <label htmlFor="msg" className="sr-only">Message</label>
          <input id="msg" placeholder="Ask about any term…" className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3" />
          <button type="submit" aria-label="Send message" className="grid h-9 w-9 place-items-center rounded-full bg-soft text-ink-2 outline-none transition-[background-color,transform] hover:bg-accent-soft hover:text-accent-ink focus-visible:ring-2 focus-visible:ring-accent active:scale-95">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M8 13V3M8 3 3.5 7.5M8 3l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </form>
      </section>

      {/* RIGHT: results */}
      <aside aria-label="Results" className="min-w-0 lg:sticky lg:top-4 lg:self-start">
        <Card className="relative p-5 sm:p-6">
          <div className="mb-1 flex items-start justify-between gap-3">
            <div>
              <Eyebrow>Results</Eyebrow>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">What you take home</h2>
            </div>
            {approved ? <Badge tone="good">Based on your approved terms</Badge> : <Badge>Preview</Badge>}
          </div>
          <div className={`transition-opacity duration-500 ${approved ? "" : "opacity-40"}`}><HeroChart /></div>
          {!approved && <p className="mt-2 text-sm text-ink-3">Shown faded. It becomes final after you approve the terms.</p>}
          {approved && (
            <div className="rise mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-md bg-warn-soft px-4 py-3"><p className="text-xs text-warn">At a $20M sale · Offer A</p><p className="font-mono text-xl font-medium text-warn">$13.3M</p></div>
              <div className="rounded-md bg-soft px-4 py-3"><p className="text-xs text-ink-3">At a $20M sale · Offer B</p><p className="font-mono text-xl font-medium text-ink">$16.0M</p></div>
            </div>
          )}
          <div className="mt-4 border-t border-line pt-3">
            <Button variant="link" onClick={() => setFormula((f) => !f)} aria-expanded={formula}>{formula ? "Hide formula" : "Show formula"}</Button>
            <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${formula ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <div className="overflow-hidden">
                <div className="mt-3 space-y-2 rounded-md bg-soft p-4 font-mono text-[13px] leading-relaxed text-ink-2">
                  <p>Offer A, sale price X:</p>
                  <p>investor = 2 × $2M first, then a share of the rest</p>
                  <p>you = X − investor</p>
                  <p className="text-ink-3">Example, X = $20M: you receive $13.3M. Offer B pays $16.0M.</p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </aside>
    </div>
  );
}
