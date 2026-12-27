import { cn } from "@/lib/utils";
import { SignParade, type SignFriend } from "./sign-parade";

export interface MottoPart {
  word: string;
  detail: string;
  /** The section of the page that is about it, whose paint the word has. */
  href: string;
  paint: string;
}

const TILTS = ["-rotate-2", "rotate-1", "-rotate-3"];
// On phones each word is followed by its own line; side by side, the words are one row and the lines the next.
const WORD_ORDER = ["order-1", "order-3", "order-5"];
const DETAIL_ORDER = ["order-2", "order-4", "order-6"];

/** Opening poster of the Wordopus page: the motto, word by word, over the mascots with their signs. */
export function MottoHero({ intro, parts, cta, friends }: { intro: string; parts: MottoPart[]; cta: React.ReactNode; friends: SignFriend[] }) {
  return (
    <section className="poster bg-candy pt-7 text-center text-ink sm:pt-11">
      <div className="mx-auto grid w-fit max-w-full justify-items-center px-4 md:grid-cols-[auto_auto_auto] md:gap-x-[1.6vw]">
        <h1 className="contents">
          <span className="mx-auto mb-5 block max-w-xs text-balance text-[15px] font-extrabold leading-tight sm:max-w-none sm:text-lg md:col-span-3 md:mb-7">
            {intro}
            <span className="sr-only">: </span>
          </span>
          {parts.map((p, i) => (
            <a
              key={p.word}
              href={p.href}
              className={cn(
                "font-display motto-word block w-fit rounded-[0.2em] px-[0.17em] pb-[0.1em] pt-[0.13em] text-[clamp(3.6rem,18.5vw,6.5rem)] uppercase leading-[0.8] transition duration-300 hover:rotate-0 hover:scale-[1.03] md:order-none md:text-[clamp(4rem,9.2vw,9.25rem)]",
                p.paint,
                TILTS[i % TILTS.length],
                WORD_ORDER[i],
              )}
              style={{ animationDelay: `${i * 0.11}s` }}
            >
              {p.word}
              {i < parts.length - 1 && <span className="sr-only">, </span>}
            </a>
          ))}
        </h1>
        {parts.map((p, i) => (
          <p key={p.word} className={cn("mb-5 mt-2 text-balance text-[15px] font-bold leading-snug md:order-none md:mb-0 md:mt-5 md:w-0 md:min-w-full md:text-base lg:text-lg lg:leading-snug", DETAIL_ORDER[i])}>
            {p.detail}
          </p>
        ))}
      </div>
      <SignParade friends={friends}>
        <div className="flex flex-col items-center">
          {cta}
          <p className="mt-3 text-sm font-bold">Free, and no account needed.</p>
        </div>
      </SignParade>
    </section>
  );
}
