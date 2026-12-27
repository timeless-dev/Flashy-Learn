import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { color } from "@/lib/colors";
import { GAMES, modeHref, type ModeId } from "@/lib/modes";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MODE_ICONS } from "../dashboard/mode-icons";
import { FRIENDS } from "../landing/languages/friends";
import { buttonVariants } from "../ui/button";
import { SectionHeader } from "../ui/primitives";
import { MemoryArt } from "./memory-art";
import { MemoryBest } from "./memory-best";
import { MoreGames } from "./more-games";

/** What a game looks like and how well it went so far. A game without these still gets its card. */
const EXTRAS: Partial<Record<ModeId, { Art: (p: { language: Language }) => React.ReactNode; Best: (p: { lang: string }) => React.ReactNode }>> = {
  memory: {
    Art: ({ language }) => <MemoryArt lang={language.code} term={FRIENDS[language.code]?.hello ?? language.native_name} meaning={FRIENDS[language.code] ? "Hello" : language.name} />,
    Best: MemoryBest,
  },
};

/** The games in short on a language's home, one tap away each. */
export function GamesSection({ lang }: { lang: string }) {
  return (
    <section>
      <SectionHeader
        title="Learn by playing"
        subtitle="Short rounds with real words."
        action={
          <Link href={`/${lang}/games`} className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
            All games
          </Link>
        }
      />
      <ul className="grid gap-3 md:grid-cols-2">
        {GAMES.map((g) => {
          const Icon = MODE_ICONS[g.id];
          const Best = EXTRAS[g.id]?.Best;
          return (
            <li key={g.id}>
              <Link href={modeHref(lang, g)} className={cn("group flex h-full flex-col rounded-[1.75rem] p-5 text-ink transition duration-200 hover:-rotate-1 hover:scale-[1.02]", color(g.color).pop)}>
                <span className="flex items-start justify-between gap-4">
                  <span>
                    <span className="font-display block text-4xl uppercase leading-[0.92]">{g.title}</span>
                    <span className="mt-2 block text-sm font-medium leading-snug">{g.blurb}</span>
                  </span>
                  <Icon aria-hidden className="size-12 shrink-0 transition duration-300 group-hover:-rotate-12 group-hover:scale-110" strokeWidth={2} />
                </span>
                {Best && (
                  <div className="mt-auto pt-5">
                    <Best lang={lang} />
                  </div>
                )}
              </Link>
            </li>
          );
        })}
        <li>
          <MoreGames className="h-full" />
        </li>
      </ul>
    </section>
  );
}

/** Every game of a language, and room for the next ones. */
export function GamesList({ language }: { language: Language }) {
  return (
    <ul className="grid gap-4">
      {GAMES.map((g) => {
        const extra = EXTRAS[g.id];
        return (
          <li key={g.id} className={cn("grid items-center gap-6 rounded-[2rem] p-5 sm:p-8 lg:grid-cols-2 lg:gap-10", color(g.color).pop)}>
            <div>
              <h2 className="font-display text-5xl uppercase leading-[0.9] sm:text-6xl">{g.title}</h2>
              <p className="mt-3 max-w-md font-medium leading-snug">{g.blurb}</p>
              {extra && (
                <div className="mt-5">
                  <extra.Best lang={language.code} />
                </div>
              )}
              <Link href={modeHref(language.code, g)} className={buttonVariants({ variant: "dark", size: "xl", className: "mt-5 w-full sm:w-auto" })}>
                Play {g.title} <ArrowRight className="size-5" />
              </Link>
            </div>
            {extra && <extra.Art language={language} />}
          </li>
        );
      })}
      <li>
        <MoreGames />
      </li>
    </ul>
  );
}
