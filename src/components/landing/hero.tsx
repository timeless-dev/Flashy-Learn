import { cn } from "@/lib/utils";
import { FlipSticker, PlayArea, type FlipStickerProps } from "./play-area";

export type HeroCard = Omit<FlipStickerProps, "className" | "rotate">;

// Where the four cards sit on a wide poster; phones and tablets get a 2x2 grid.
const SPOTS = [
  { rotate: -6, className: "lg:absolute lg:left-[3.5%] lg:top-[41%] lg:w-60" },
  { rotate: 5, className: "lg:absolute lg:right-[3.5%] lg:top-[43%] lg:w-60" },
  { rotate: 5, className: "lg:absolute lg:bottom-[7%] lg:left-[17%] lg:w-60" },
  { rotate: -5, className: "lg:absolute lg:bottom-[6%] lg:right-[17%] lg:w-60" },
];

/** Opening poster: a big headline with up to four cards to flip and throw. */
export function PosterHero({
  className,
  title,
  kicker,
  sticker,
  blurb,
  cta,
  cards = [],
  locale,
}: {
  /** Paint and text colour. */
  className: string;
  title: React.ReactNode;
  /** A plain line above the headline, part of the main heading: says what the page is about. */
  kicker?: string;
  /** Something perched on the headline. */
  sticker?: React.ReactNode;
  blurb: React.ReactNode;
  cta: React.ReactNode;
  cards?: HeroCard[];
  locale?: string;
}) {
  return (
    <PlayArea locale={locale} className={cn("px-5 pb-10 pt-14 sm:pt-16", cards.length > 0 ? "lg:min-h-[46rem] lg:pb-0 lg:pt-14" : "sm:pb-20", className)}>
      <div className="relative mx-auto text-center">
        <div className="relative mx-auto w-fit">
          <h1 className="font-display text-[clamp(4.4rem,23vw,8rem)] uppercase leading-[0.86] sm:text-[clamp(7rem,12.5vw,11rem)]">
            {/* as wide as the headline, never wider: the sticker is placed against its edge */}
            {kicker && <span className="mb-5 block w-0 min-w-full text-balance font-sans text-lg font-extrabold normal-case leading-tight sm:text-xl">{kicker} </span>}
            {title}
          </h1>
          {sticker}
        </div>
        <p className="mx-auto mt-7 max-w-md text-balance text-xl font-bold leading-snug">{blurb}</p>
        <div className="mt-7 flex justify-center">{cta}</div>
        <p className="mt-3 text-sm font-bold text-ink">Free, and no account needed.</p>
      </div>

      {cards.length > 0 && (
        <>
          <div className="mx-auto mt-28 grid max-w-md grid-cols-2 gap-x-4 gap-y-24 sm:max-w-xl lg:contents">
            {cards.slice(0, SPOTS.length).map((c, i) => (
              <FlipSticker key={c.term} {...c} {...SPOTS[i]} />
            ))}
          </div>
          <p className="mt-10 text-center text-sm font-bold text-ink lg:absolute lg:inset-x-0 lg:bottom-9 lg:mt-0">
            Tap a card to flip it.
            <br className="hidden lg:block" /> Drag it to throw it.
          </p>
        </>
      )}
    </PlayArea>
  );
}
