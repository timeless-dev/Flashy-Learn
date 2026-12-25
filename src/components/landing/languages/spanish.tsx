import { Cactus, Guitar, Parrot, Taco } from "../../art/spain";
import { Sun } from "../../art/illustrations";
import { Blossom, Bubble, Burst, Dots, Heart, PillStack } from "../../art/sticker-shapes";
import { WordSticker } from "../play-area";
import { VerbSpinner } from "../verb-spinner";
import type { LanguageLanding } from "./types";

export const spanish: LanguageLanding = {
  paint: { hero: "bg-tangerine text-ink", play: "bg-pop-sky", hill: "bg-leaf", round: "bg-lemon", topics: "bg-candy" },
  hero: {
    title: (
      <>
        Spanish
        <br className="sm:hidden" /> that
        <br /> sticks
      </>
    ),
    sticker: (
      <WordSticker
        say="el loro"
        meaning="parrot, el loro"
        className="absolute -right-7 top-[33%] w-16 sm:-bottom-4 sm:right-2 sm:top-auto sm:w-24 lg:-bottom-6 lg:right-4 lg:w-28 xl:w-36"
        bubbleClassName="left-auto right-0 lg:left-1/2 lg:right-auto"
      >
        <Parrot className="w-full" />
      </WordSticker>
    ),
    blurb: (cards) => `${cards.toLocaleString("en-US")} cards, from your first ¡Hola! to DELE C2. Each one comes back just before you’d forget it.`,
    cards: [
      { term: "el sol", meaning: "The sun", paint: "bg-pop-sky", art: <Sun className="w-28 sm:w-36" /> },
      { term: "el taco", meaning: "The taco", paint: "bg-candy", art: <Taco className="w-32 sm:w-40" /> },
      { term: "la guitarra", meaning: "The guitar", paint: "bg-leaf", art: <Guitar className="w-32 sm:w-40" /> },
      { term: "el cactus", meaning: "The cactus", paint: "bg-lemon", art: <Cactus className="w-24 sm:w-32" /> },
    ],
  },
  play: {
    title: "Spin a verb",
    text: "The end of a Spanish verb tells you who and when. Turn the reels and watch the red part change.",
    toy: <VerbSpinner />,
    stickers: (
      <>
        <WordSticker say="¡Sí!" meaning="Yes!" rotate={-8} className="xl:absolute xl:left-[7%] xl:top-28">
          <Blossom className="size-24 text-4xl sm:size-28 sm:text-5xl">¡Sí!</Blossom>
        </WordSticker>
        <WordSticker say="español" meaning="Spanish, the language" rotate={6} className="xl:absolute xl:right-[4%] xl:top-24">
          <Dots text="español" className="text-lg sm:text-xl" />
        </WordSticker>
        <WordSticker say="Más despacio, por favor" meaning="Slower, please" rotate={4} className="max-sm:hidden xl:absolute xl:right-[8%] xl:top-[19rem]">
          <PillStack lines={["Más", "despacio,", "por favor"]} className="text-xl sm:text-2xl" />
        </WordSticker>
        <WordSticker say="¿En serio?" meaning="Really?" rotate={-5} className="max-sm:hidden xl:absolute xl:left-[4%] xl:top-[21rem]">
          <Bubble className="h-20 w-28 text-xl sm:h-24 sm:w-36 sm:text-3xl">
            <span className="-mt-4 block">¿En serio?</span>
          </Bubble>
        </WordSticker>
        <WordSticker say="¡Qué guay!" meaning="How cool! (in Spain)" rotate={9} className="xl:absolute xl:left-[9%] xl:top-[34rem]">
          <Burst className="size-24 text-xl sm:size-32 sm:text-2xl">¡Qué guay!</Burst>
        </WordSticker>
        <WordSticker say="Te quiero" meaning="I love you" rotate={-7} className="max-sm:hidden xl:absolute xl:right-[6%] xl:top-[35rem]">
          <Heart className="h-20 w-24 text-xl text-cream sm:h-24 sm:w-28 sm:text-2xl">
            <span className="-mt-3 block">Te quiero</span>
          </Heart>
        </WordSticker>
      </>
    ),
  },
  ladder: {
    title: "Climb to DELE",
    text: "Every word is filed under the exam level that expects it. Pick a step.",
    script: { label: "ñ", body: "Spanish is written the way it sounds. Learn the few letters that differ from English and you can read any word aloud." },
    mascot: <Sun className="die-cut w-full" />,
  },
  round: [
    { term: "Tengo hambre", meaning: "I'm hungry", hint: "Word for word it is “I have hunger”.", paint: "bg-tangerine" },
    { term: "el amigo", meaning: "Friend", hint: "If she is a woman, it is la amiga.", paint: "bg-candy" },
    { term: "la mariposa", meaning: "Butterfly", hint: "Say it slowly: ma-ri-PO-sa.", paint: "bg-pop-sky" },
    { term: "Me gusta", meaning: "I like it", hint: "Word for word it is “it pleases me”.", paint: "bg-leaf" },
    { term: "el café", meaning: "Coffee", hint: "The accent says: press on the last part. It is also the place you drink it in.", paint: "bg-pop-rose" },
  ],
  goodbye: {
    title: "Goodbye",
    say: "¡Adiós!",
    meaning: "Goodbye!",
    line: "A little every day. Un poco cada día.",
    letterClassName: "text-[clamp(4rem,19vw,14rem)]",
    letters: [
      { text: "¡", rotate: 6, paint: "text-ink" },
      { text: "A", rotate: -8, paint: "text-lemon" },
      { text: "d", rotate: 5, paint: "text-candy" },
      { text: "i", rotate: -4, paint: "text-cream" },
      { text: "ó", rotate: 7, paint: "text-lemon" },
      { text: "s", rotate: -6, paint: "text-candy" },
      { text: "!", rotate: 9, paint: "text-ink" },
    ],
  },
};
