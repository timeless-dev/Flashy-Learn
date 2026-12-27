"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { mixed, type Taster } from "@/lib/lessons/taster";
import { cn, shuffle } from "@/lib/utils";
import { buttonVariants } from "../ui/button";
import { sayIn, useTaster } from "./tasters";

type Side = "word" | "meaning";
interface Tile {
  side: Side;
  /** Which word it belongs to. */
  i: number;
}

const same = (a: Tile | null, b: Tile) => a?.side === b.side && a.i === b.i;

function Round({ taster }: { taster: Taster }) {
  const { words } = taster;
  const [order, setOrder] = useState(() => ({ word: words.map((_, i) => i), meaning: mixed(words.map((_, i) => i)) }));
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrong, setWrong] = useState<Tile[]>([]);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [time, setTime] = useState(0);
  const done = matched.length === words.length;

  const pick = (tile: Tile, at: number) => {
    if (startAt === null) setStartAt(at);
    if (tile.side === "word") sayIn(taster, words[tile.i].spoken, words[tile.i].audio);
    if (!selected || selected.side === tile.side) return setSelected(same(selected, tile) ? null : tile);
    setSelected(null);
    if (selected.i !== tile.i) {
      setWrong([selected, tile]);
      window.setTimeout(() => setWrong([]), 450);
      return;
    }
    setMatched([...matched, tile.i]);
    if (matched.length + 1 === words.length) setTime(at - (startAt ?? at));
  };

  const again = () => {
    setOrder({ word: shuffle(order.word), meaning: shuffle(order.meaning) });
    setMatched([]);
    setSelected(null);
    setStartAt(null);
  };

  const column = (side: Side) => (
    <div className="grid gap-2.5 sm:gap-3">
      {order[side].map((i) => {
        const tile = { side, i };
        const isMatched = matched.includes(i);
        const isWrong = wrong.some((w) => same(w, tile));
        const isSelected = same(selected, tile);
        const { term, romanization, meaning } = words[i];
        return (
          <button
            key={i}
            type="button"
            disabled={isMatched}
            aria-pressed={isSelected}
            onClick={(e) => pick(tile, e.timeStamp)}
            className={cn(
              "flex min-h-20 w-full min-w-0 flex-col items-center justify-center rounded-3xl border-2 bg-card px-2 py-3 text-center transition sm:px-4",
              isMatched ? "border-leaf bg-pop-emerald/30 opacity-70" : isWrong ? "animate-shake border-tomato bg-pop-rose/30" : isSelected ? "-rotate-2 border-ink bg-pop-sky" : "border-transparent hover:border-ink",
            )}
          >
            {side === "word" ? (
              <>
                <span lang={taster.code} className="font-kr max-w-full text-lg font-black leading-tight sm:text-xl">
                  {term}
                </span>
                {romanization && <span className="text-xs font-medium text-slate-700">{romanization}</span>}
              </>
            ) : (
              <span className="text-sm font-bold leading-snug sm:text-base">{meaning}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3">
        {column("word")}
        {column("meaning")}
      </div>
      <p role="status" className="mt-4 min-h-6 text-center font-bold leading-snug">
        {done ? `All matched in ${(time / 1000).toFixed(1)} seconds!` : `${matched.length} of ${words.length} pairs`}
      </p>
      <div className="mt-3 flex gap-3">
        <Link href={`/${taster.code}/match`} className={buttonVariants({ variant: "dark", size: "xl", className: "min-w-0 flex-1 px-4" })}>
          Play more words <ArrowRight className="size-5 max-[359px]:hidden" />
        </Link>
        <button type="button" onClick={again} aria-label="Start the round again" className={buttonVariants({ variant: "secondary", size: "xl", className: "w-14 shrink-0 px-0" })}>
          <RotateCcw className="size-5" />
        </button>
      </div>
    </>
  );
}

/** A short round of Match pairs with the words of the lesson above. Nothing is saved. */
export function MatchTaster() {
  const { current } = useTaster();
  return (
    <div data-study={current.code} className="h-full rounded-[2rem] bg-cream p-4 text-ink sm:p-6">
      <h3 className="font-display text-3xl uppercase leading-none sm:text-4xl">Match pairs</h3>
      <p className="mt-2 font-medium leading-snug">Tap a word, then its meaning. How fast can you clear the board?</p>
      <Round key={current.code} taster={current} />
    </div>
  );
}
