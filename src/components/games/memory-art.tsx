import { shortMeaning } from "@/lib/memory";
import { cn } from "@/lib/utils";

// Where the two open cards lie on the little board: four across, three down.
const CARDS = 12;
const WORD = 1;
const ENGLISH = 6;

/** What Memory looks like: a small board with a word and its English turned up. */
export function MemoryArt({ lang, term, meaning, className }: { lang: string; term: string; meaning: string; className?: string }) {
  return (
    <div aria-hidden className={cn("grid grid-cols-4 gap-1.5", className)}>
      {Array.from({ length: CARDS }, (_, i) => (
        <span key={i} className={cn("grid h-14 min-w-0 place-items-center overflow-hidden rounded-2xl px-1 text-center text-xs font-bold leading-tight text-ink", i === WORD ? "bg-pop-sky" : i === ENGLISH ? "bg-lemon" : "bg-tomato")}>
          {i === WORD && (
            <span lang={lang} className="font-kr max-w-full">
              {term}
            </span>
          )}
          {i === ENGLISH && shortMeaning({ type: "word", meaning })}
        </span>
      ))}
    </div>
  );
}
