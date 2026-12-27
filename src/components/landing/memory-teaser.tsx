"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { MemoryArt } from "../games/memory-art";
import { buttonVariants } from "../ui/button";
import { useTaster } from "./tasters";

/** What Memory looks like, with a word of the chosen language, and the way to the games of that language. */
export function MemoryTeaser() {
  const { current } = useTaster();
  const word = current.words[0];
  return (
    <div data-study={current.code} className="grid items-center gap-6 rounded-[2rem] bg-cream p-5 text-ink sm:p-8 lg:grid-cols-2 lg:gap-10">
      <div>
        <h3 className="font-display text-5xl uppercase leading-[0.9] sm:text-6xl">Memory</h3>
        <p className="mt-3 font-medium leading-snug">100 cards, face down. Flip two and find each word with its English. Can you beat your best?</p>
        <Link href={`/${current.code}/games`} className={buttonVariants({ variant: "dark", size: "xl", className: "mt-5 w-full px-4 sm:w-auto sm:px-8" })}>
          Go to {current.name} games <ArrowRight className="size-5" />
        </Link>
      </div>
      <MemoryArt lang={current.code} term={word.term} meaning={word.meaning} />
    </div>
  );
}
