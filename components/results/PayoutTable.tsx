import type { PayoutResult } from "@/lib/types";
import { formatPct, formatUsd } from "@/lib/exports/format";

export function PayoutTable({ result, caption }: { result: PayoutResult; caption?: string }) {
  return (
    <>
      <ul className="space-y-2 sm:hidden" aria-label={caption ?? "Payout by sale price"}>
        {result.rows.map((r) => (
          <li key={r.exit} className="ol-card !rounded-2xl p-3.5">
            <p className="text-sm font-semibold text-ink">Sale at {formatUsd(r.exit)}</p>
            <dl className="mt-1.5 grid grid-cols-3 gap-2 text-xs">
              <div><dt className="text-ink-3">You get</dt><dd className="text-sm font-semibold text-ink">{formatUsd(r.founderPayout)}</dd></div>
              <div><dt className="text-ink-3">Your share</dt><dd className="text-sm font-semibold text-ink">{formatPct(r.founderPct)}</dd></div>
              <div><dt className="text-ink-3">Investor</dt><dd className="text-sm font-semibold text-ink">{formatUsd(r.investorPayout)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
    <div className="ol-table-wrap hidden overflow-x-auto sm:block">
      <table className="ol-table w-full min-w-[420px] border-collapse text-sm">
        <caption className="sr-only">{caption ?? "Payout by sale price"}</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-3">
            <th scope="col" className="px-4 py-2.5 font-medium">Sale price</th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">Founder gets</th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">Founder share</th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">Investor gets</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((r) => (
            <tr key={r.exit} className="border-b border-line">
              <th scope="row" className="px-4 py-2.5 text-left font-medium">{formatUsd(r.exit)}</th>
              <td className="px-4 py-2.5 text-right font-medium text-ink">{formatUsd(r.founderPayout)}</td>
              <td className="px-4 py-2.5 text-right">{formatPct(r.founderPct)}</td>
              <td className="px-4 py-2.5 text-right">{formatUsd(r.investorPayout)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
