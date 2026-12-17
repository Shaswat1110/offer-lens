/** Display helpers shared by exports and the result components. Formatting only, no payout math. */

export function formatUsd(n: number): string {
  const sign = n < 0 ? "-" : "";
  const v = Math.abs(n);
  const trim = (x: number) => x.toFixed(1).replace(/\.0$/, "");
  if (v >= 1e9) return `${sign}$${trim(v / 1e9)}B`;
  if (v >= 1e6) return `${sign}$${trim(v / 1e6)}M`;
  if (v >= 1e3) return `${sign}$${trim(v / 1e3)}K`;
  return `${sign}$${Math.round(v)}`;
}

export function formatPct(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits).replace(/\.0+$/, "")}%`;
}

/** "Jan 5, 2027" from an ISO date, in UTC so it never shifts by time zone. */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
