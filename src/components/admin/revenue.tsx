"use client";

import { useId, useState } from "react";
import { count, money, revenue } from "@/lib/admin-figures";
import { useStoredString } from "@/lib/use-stored";

const RATE_KEY = "flashy:admin:rate";
const FIRST_RATE = 10;

const read = (s: string | null) => {
  const n = s === null || s.trim() === "" ? NaN : Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** What ads might earn. A guess on purpose: no ads are running. */
export function Revenue({ visits, period }: { visits: number; period: string }) {
  const id = useId();
  const stored = useStoredString(RATE_KEY);
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? stored ?? String(FIRST_RATE);
  const rate = read(text) ?? read(stored) ?? FIRST_RATE;

  function change(value: string) {
    setTyped(value);
    if (read(value) === null) return;
    try {
      window.localStorage.setItem(RATE_KEY, value);
    } catch {
      // It still counts for this visit.
    }
  }

  return (
    <section className="surface bg-lemon p-5 sm:p-6">
      <h2 className="text-sm font-bold text-ink">Ad revenue estimate</h2>
      <p className="font-display mt-2 text-5xl leading-none text-ink">{money(revenue(visits, rate))}</p>
      <p className="mt-2 text-sm font-medium text-ink">
        {count(visits)} visits {period} ÷ 1,000 × {money(rate)}
      </p>
      <label htmlFor={id} className="mt-5 block text-sm font-bold text-ink">
        Earnings per 1,000 visits
      </label>
      <span className="relative mt-1.5 block max-w-40">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-ink">$</span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={text}
          onChange={(e) => change(e.target.value)}
          aria-invalid={read(text) === null}
          aria-describedby={`${id}-hint`}
          className="h-11 w-full rounded-xl border-2 border-ink/20 bg-card pl-8 pr-3 font-bold text-ink outline-none focus:border-ink"
        />
      </span>
      <p id={`${id}-hint`} className="mt-3 text-sm leading-snug text-ink">
        No ads are running, so this is only an estimate. $10 is a starting guess: replace it when a partner names a rate.
      </p>
    </section>
  );
}
