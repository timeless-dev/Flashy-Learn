"use client";

import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { landingHref } from "@/lib/landing";
import { findLanguages } from "@/lib/language-search";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FRIENDS } from "../landing/languages/friends";
import { Button, buttonVariants } from "../ui/button";

export interface LanguageEntry extends Language {
  exam: string | null;
  /** What there is to learn with, in a few words each. */
  facts: string[];
}

function LanguageCard({ language: l }: { language: LanguageEntry }) {
  const friend = FRIENDS[l.code];
  return (
    <li className={cn("relative flex flex-col overflow-hidden rounded-[2rem] p-5 sm:p-7", l.is_active ? (friend?.poster ?? "bg-tomato text-cream") : "bg-slate-100 text-ink")}>
      {friend && <friend.Art className="die-cut pointer-events-none absolute -right-2 top-5 w-28 rotate-6 sm:right-5 sm:w-36" />}
      <h2 className="font-display relative pr-24 text-[2.75rem] uppercase leading-[0.88] sm:text-5xl">{l.name}</h2>
      <p lang={l.code} className="font-display mt-1.5 text-2xl leading-none text-ink">
        {l.native_name}
      </p>
      {l.is_active ? (
        <>
          {l.tagline && <p className="relative mt-4 max-w-[60%] font-bold leading-snug">{l.tagline}</p>}
          <ul className="mb-6 mt-5 flex flex-wrap gap-2">
            {l.facts.map((f) => (
              <li key={f} className="rounded-full bg-cream px-3.5 py-1.5 text-sm font-bold text-ink">
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-auto grid grid-cols-2 gap-2">
            <Link href={landingHref(l)} aria-label={`Look around ${l.name}`} className={buttonVariants({ variant: "cream", size: "lg", className: "px-3" })}>
              Look around
            </Link>
            <Link href={`/${l.code}`} aria-label={`Start ${l.name} now`} className={buttonVariants({ variant: "dark", size: "lg", className: "px-3" })}>
              Start now <ArrowRight className="size-4" />
            </Link>
          </div>
        </>
      ) : (
        <p className="mt-6 w-fit rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">Coming later</p>
      )}
    </li>
  );
}

/** Every language, with a search that narrows them down while typing. */
export function LanguageExplorer({ languages }: { languages: LanguageEntry[] }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const shown = findLanguages(languages, query);
  const clear = () => {
    setQuery("");
    input.current?.focus();
  };

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative mx-auto max-w-xl">
        <Search aria-hidden className="pointer-events-none absolute left-5 top-1/2 size-6 -translate-y-1/2 text-ink" />
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search languages"
          placeholder="Language or exam"
          className="h-16 w-full rounded-full border-2 border-ink bg-card pl-14 pr-14 text-lg font-bold text-ink outline-none placeholder:font-medium placeholder:text-slate-500 focus-visible:ring-4 focus-visible:ring-lemon"
        />
        {query && (
          <button type="button" onClick={clear} aria-label="Clear the search" className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-ink transition hover:bg-lemon">
            <X className="size-5" />
          </button>
        )}
      </form>
      <p role="status" className="mt-4 text-center text-sm font-bold">
        {query.trim() ? `${shown.length} of ${languages.length} languages` : `${languages.length} languages`}
      </p>
      {shown.length ? (
        <ul className="mt-6 grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((l) => (
            <LanguageCard key={l.code} language={l} />
          ))}
        </ul>
      ) : (
        <div className="mx-auto mt-6 max-w-xl rounded-[2rem] bg-candy p-8 text-center text-ink">
          <h2 className="font-display text-4xl uppercase leading-[0.92]">Not here yet</h2>
          <p className="mt-3 break-words font-medium leading-snug">We don’t teach “{query.trim()}” yet. Check the spelling, or see what is ready to learn now.</p>
          <Button variant="dark" size="lg" className="mt-5" onClick={clear}>
            Show all languages
          </Button>
        </div>
      )}
    </>
  );
}
