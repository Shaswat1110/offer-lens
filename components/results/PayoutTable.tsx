import type { PayoutResult } from "@/lib/types";
import { formatPct, formatUsd } from "@/lib/exports/format";

export function PayoutTable({ result, caption }: { result: PayoutResult; caption?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-sm tabular-nums">
        <caption className="sr-only">{caption ?? "Payout by sale price"}</caption>
        <thead>
          <tr className="border-b border-zinc-200 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
            <th scope="col" className="py-2 pr-3 font-medium">Sale price</th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">Founder gets</th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">Founder share</th>
            <th scope="col" className="py-2 text-right font-medium">Investor gets</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((r) => (
            <tr key={r.exit} className="border-b border-zinc-100 dark:border-zinc-900">
              <th scope="row" className="py-2 pr-3 text-left font-medium">{formatUsd(r.exit)}</th>
              <td className="py-2 pr-3 text-right">{formatUsd(r.founderPayout)}</td>
              <td className="py-2 pr-3 text-right">{formatPct(r.founderPct)}</td>
              <td className="py-2 text-right">{formatUsd(r.investorPayout)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
