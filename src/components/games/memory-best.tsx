"use client";

import { BOARDS, bestKey, MAX_WORDS, pairsFor } from "@/lib/memory";
import { useStoredString } from "@/lib/use-stored";

function Best({ lang, name, pairs }: { lang: string; name: string; pairs: number }) {
  const best = useStoredString(bestKey(lang, pairs));
  return (
    <li className="rounded-2xl bg-cream px-3 py-2.5 text-center text-ink">
      <span className="font-display block text-xl uppercase leading-none">{name}</span>
      <span className="mt-1 block text-xs font-bold">{best ? `Best: ${best} tries` : "No best yet"}</span>
    </li>
  );
}

/** The best score on each board of Memory, as saved in this browser. */
export function MemoryBest({ lang }: { lang: string }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {BOARDS.map((b) => (
        <Best key={b.size} lang={lang} name={b.name} pairs={pairsFor(b.size, MAX_WORDS)} />
      ))}
    </ul>
  );
}
