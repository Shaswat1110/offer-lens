import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";

export const Table = (p: HTMLAttributes<HTMLTableElement>) => (
  <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm" {...p} /></div>
);
export const Th = ({ className = "", ...p }: ThHTMLAttributes<HTMLTableCellElement>) => (
  <th className={`border-b border-line px-3 py-2 text-xs font-medium uppercase tracking-wider text-ink-3 ${className}`} {...p} />
);
export const Td = ({ className = "", ...p }: TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={`px-3 py-3 align-top ${className}`} {...p} />
);
export const Tr = ({ flagged, className = "", ...p }: HTMLAttributes<HTMLTableRowElement> & { flagged?: boolean }) => (
  <tr className={`border-b border-line last:border-0 ${flagged ? "bg-warn-soft/70" : ""} ${className}`} {...p} />
);
