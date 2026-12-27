"use client";

import type { GameBoard } from "@/lib/games";
import { BOARDS, MAX_WORDS, pairsFor } from "@/lib/memory";
import { useBests } from "@/lib/progress/use-bests";

function Best({ name, best }: { name: string; best: number | null }) {
  return (
    <li className="rounded-2xl bg-cream px-3 py-2.5 text-center text-ink">
      <span className="font-display block text-xl uppercase leading-none">{name}</span>
      <span className="mt-1 block text-xs font-bold">{best ? `Best: ${best} tries` : "No best yet"}</span>
    </li>
  );
}

/** The best score on each board of Memory. */
export function MemoryBest({ lang }: { lang: string }) {
  const board = (size: (typeof BOARDS)[number]["size"]): GameBoard => ({ game: "memory", lang, pairs: pairsFor(size, MAX_WORDS) });
  const { best } = useBests(BOARDS.map((b) => board(b.size)));
  return (
    <ul className="grid grid-cols-3 gap-2">
      {BOARDS.map((b) => (
        <Best key={b.size} name={b.name} best={best(board(b.size))} />
      ))}
    </ul>
  );
}
