"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { shortMeaning } from "@/lib/memory";
import { cn } from "@/lib/utils";
import { buttonVariants } from "../ui/button";
import { useTaster } from "./tasters";

// Where the two open cards lie on the little board: four across, three down.
const CARDS = 12;
const WORD = 1;
const ENGLISH = 6;

/** What Memory looks like, with a word of the chosen language, and the way in. */
export function MemoryTeaser() {
  const { current } = useTaster();
  const word = current.words[0];
  return (
    <div data-study={current.code} className="rounded-[2rem] bg-cream p-4 text-ink sm:p-6">
      <h3 className="font-display text-3xl uppercase leading-none sm:text-4xl">Memory</h3>
      <p className="mt-2 font-medium leading-snug">100 cards, face down. Flip two and find each word with its English. Can you beat your best?</p>
      <div aria-hidden className="mt-4 grid grid-cols-4 gap-1.5">
        {Array.from({ length: CARDS }, (_, i) => (
          <span key={i} className={cn("grid h-14 min-w-0 place-items-center overflow-hidden rounded-2xl px-1 text-center text-xs font-bold leading-tight", i === WORD ? "bg-pop-sky" : i === ENGLISH ? "bg-lemon" : "bg-tomato")}>
            {i === WORD && (
              <span lang={current.code} className="font-kr max-w-full">
                {word.term}
              </span>
            )}
            {i === ENGLISH && shortMeaning({ type: "word", meaning: word.meaning })}
          </span>
        ))}
      </div>
      <Link href={`/${current.code}/memory`} className={buttonVariants({ variant: "dark", size: "xl", className: "mt-4 w-full px-4" })}>
        Play Memory <ArrowRight className="size-5" />
      </Link>
    </div>
  );
}
