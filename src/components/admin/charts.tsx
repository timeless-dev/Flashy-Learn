"use client";

import { useState } from "react";
import { count, share, ticks } from "@/lib/admin-figures";
import type { Named } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

export interface Column {
  key: string;
  /** Full name, for the readout and the table. */
  name: string;
  /** Short name under the axis. */
  short: string;
  value: number;
}

/** One figure over time, as columns. Point at one, or use the arrow keys, to read it. */
export function Columns({ data, unit, every = 1, plain = false }: { data: Column[]; unit: [string, string]; every?: number; plain?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const steps = ticks(Math.max(0, ...data.map((d) => d.value)));
  const top = steps[steps.length - 1];
  const active = at !== null ? data[at] : undefined;
  const say = (d: Column) => `${count(d.value)} ${d.value === 1 ? unit[0] : unit[1]}`;
  const best = data.reduce<Column | null>((a, d) => (d.value > (a?.value ?? 0) ? d : a), null);

  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.min(data.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * data.length))));
  };
  const key = (e: React.KeyboardEvent) => {
    const from = at ?? (e.key === "ArrowLeft" ? data.length : -1);
    const to = e.key === "ArrowRight" ? from + 1 : e.key === "ArrowLeft" ? from - 1 : e.key === "Home" ? 0 : e.key === "End" ? data.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setAt(Math.min(data.length - 1, Math.max(0, to)));
  };

  return (
    <div>
      <div className="flex gap-2">
        <div aria-hidden className="relative h-44 w-9 shrink-0 print:h-28 text-right text-xs tabular-nums text-slate-600">
          {steps.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(t / top) * 100}%` }}>
              {count(t)}
            </span>
          ))}
        </div>
        <div
          {...(!plain && { tabIndex: 0, onPointerMove: point, onPointerDown: point, onPointerLeave: () => setAt(null), onKeyDown: key, onBlur: () => setAt(null) })}
          role="img"
          aria-label={`${best ? `Highest: ${say(best)}, ${best.name}.` : `No ${unit[1]} yet.`}${active ? ` ${active.name}: ${say(active)}.` : ""}`}
          className="relative h-44 min-w-0 flex-1 touch-pan-y print:h-28"
        >
          {steps.map((t) => (
            <span key={t} className={cn("absolute inset-x-0 h-px [print-color-adjust:exact]", t === 0 ? "bg-slate-300" : "bg-slate-200")} style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {data.map((d, i) => (
              <span key={d.key} className={cn("flex h-full min-w-0 flex-1 items-end justify-center px-px", at === i && "bg-ink/5")}>
                <span
                  className={cn("w-full max-w-6 rounded-t-[4px] [print-color-adjust:exact]", at === i ? "bg-brand-800" : "bg-poppy")}
                  style={{ height: `${(d.value / top) * 100}%`, minHeight: d.value > 0 ? 2 : 0 }}
                />
              </span>
            ))}
          </div>
          {active && at !== null && (
            <span
              className={cn("pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-sm leading-tight text-cream shadow-lift", at < data.length / 2 ? "" : "-translate-x-full")}
              style={{ left: `${((at + (at < data.length / 2 ? 1 : 0)) / data.length) * 100}%` }}
            >
              <span className="block font-bold">{say(active)}</span>
              <span className="block text-xs">{active.name}</span>
            </span>
          )}
        </div>
      </div>
      <div aria-hidden className="ml-11 mt-2 flex text-xs text-slate-600">
        {data.map((d, i) => (
          <span key={d.key} className="relative h-4 min-w-0 flex-1">
            {i % every === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{d.short}</span>}
          </span>
        ))}
      </div>
      {!plain && (
        <details className="mt-4 text-sm">
          <summary className="w-fit cursor-pointer font-bold text-slate-700 hover:text-ink">Show as a table</summary>
          <table className="mt-2 w-full max-w-sm">
            <tbody className="divide-y divide-slate-100">
              {data.map((d) => (
                <tr key={d.key}>
                  <th scope="row" className="py-1.5 text-left font-medium text-slate-700">
                    {d.name}
                  </th>
                  <td className="py-1.5 text-right font-bold tabular-nums">{count(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}

const FIRST = 6;

/** Named counts, most first, each with a bar. `whole` is every visitor of the period. */
export function BarList({ rows, whole, name, all = false }: { rows: Named[]; whole: number; name: (key: string) => string; all?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return <p className="text-sm text-slate-600">Nothing counted in this month.</p>;
  const shown = open || all ? rows : rows.slice(0, FIRST);
  return (
    <>
      <ul className="space-y-3 print:space-y-1.5">
        {shown.map((r) => (
          <li key={r.name}>
            <span className="flex items-baseline gap-3 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{name(r.name)}</span>
              <span className="font-bold tabular-nums text-ink">{count(r.visitors)}</span>
              <span className="w-10 text-right tabular-nums text-slate-600">{share(r.visitors, whole)}</span>
            </span>
            <span className="mt-1.5 block h-2 rounded-r-[4px] bg-slate-100 print:mt-0.5 print:h-1.5 [print-color-adjust:exact]">
              <span className="block h-full rounded-r-[4px] bg-poppy [print-color-adjust:exact]" style={{ width: `${whole ? Math.max(1, (r.visitors / whole) * 100) : 0}%` }} />
            </span>
          </li>
        ))}
      </ul>
      {rows.length > FIRST && !all && (
        <Button variant="ghost" size="sm" className="-ml-3 mt-3" onClick={() => setOpen((v) => !v)}>
          {open ? "Show fewer" : `Show all ${rows.length}`}
        </Button>
      )}
    </>
  );
}
