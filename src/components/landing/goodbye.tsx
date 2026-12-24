import { cn } from "@/lib/utils";
import { PlayArea, WordSticker } from "./play-area";

export interface GoodbyeLetter {
  /** What is printed. */
  text: string;
  /** What is spoken and what it means, if not the same for every letter. */
  say?: string;
  meaning?: string;
  locale?: string;
  paint: string;
  rotate: number;
}

/** Closing poster: a goodbye in letters you can knock about. */
export function Goodbye({
  title,
  showTitle = false,
  letters,
  say,
  meaning,
  locale,
  line,
  cta,
  letterClassName = "text-[clamp(5rem,23vw,17rem)]",
}: {
  title: string;
  showTitle?: boolean;
  letters: GoodbyeLetter[];
  say?: string;
  meaning?: string;
  locale?: string;
  line: React.ReactNode;
  cta: React.ReactNode;
  letterClassName?: string;
}) {
  return (
    <PlayArea locale={locale} className="bg-tomato px-5 py-14 text-center sm:py-20">
      <h2 className={showTitle ? "font-display text-[clamp(3.4rem,14vw,9rem)] uppercase leading-[0.88] text-cream" : "sr-only"}>{title}</h2>
      <div className={cn("flex flex-wrap items-center justify-center gap-x-1 sm:gap-x-4", showTitle && "mt-10 gap-x-6 gap-y-4 sm:gap-x-12")}>
        {letters.map((l) => (
          <WordSticker key={l.text} say={l.say ?? say ?? l.text} meaning={l.meaning ?? meaning ?? ""} locale={l.locale} rotate={l.rotate}>
            <span lang={l.locale ?? locale} className={cn("font-display block leading-none", letterClassName, l.paint)}>
              {l.text}
            </span>
          </WordSticker>
        ))}
      </div>
      <p className="mx-auto mt-8 max-w-md text-xl font-bold leading-snug text-cream">{line}</p>
      <div className="mt-6 flex justify-center">{cta}</div>
    </PlayArea>
  );
}
