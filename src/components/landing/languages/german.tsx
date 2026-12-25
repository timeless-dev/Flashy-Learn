import { Dachshund, Gnome, Hedgehog, Pretzel, Toadstool } from "../../art/germany";
import { Blossom, Bubble, Burst, Dots, Heart, PillStack } from "../../art/sticker-shapes";
import { WordSticker } from "../play-area";
import { WordSnapper } from "../word-snapper";
import type { LanguageLanding } from "./types";

export const german: LanguageLanding = {
  paint: { hero: "bg-lemon text-ink", play: "bg-candy", hill: "bg-leaf", round: "bg-pop-sky", topics: "bg-tangerine" },
  hero: {
    title: (
      <>
        German
        <br className="sm:hidden" /> that
        <br /> sticks
      </>
    ),
    sticker: (
      <WordSticker
        say="der Dackel"
        meaning="dachshund, long like a German noun"
        className="absolute -right-9 top-[43%] w-24 sm:-right-4 sm:bottom-0 sm:top-auto sm:w-36 lg:right-2 lg:w-36 xl:-right-2 xl:w-52"
        bubbleClassName="left-auto right-0 lg:left-1/2 lg:right-auto"
      >
        <Dachshund className="w-full" />
      </WordSticker>
    ),
    blurb: (cards) => `${cards.toLocaleString("en-US")} cards, from your first Hallo to Goethe C2. Each one comes back just before you’d forget it.`,
    cards: [
      { term: "die Brezel", meaning: "The pretzel", paint: "bg-leaf", art: <Pretzel className="w-28 sm:w-36" /> },
      { term: "der Igel", meaning: "The hedgehog", paint: "bg-candy", art: <Hedgehog className="w-32 sm:w-40" /> },
      { term: "der Pilz", meaning: "The mushroom", paint: "bg-pop-sky", art: <Toadstool className="w-28 sm:w-36" /> },
      { term: "der Gartenzwerg", meaning: "The garden gnome", paint: "bg-tangerine", art: <Gnome className="w-24 sm:w-32" /> },
    ],
  },
  play: {
    title: "Snap two words",
    text: "German makes new words by joining old ones. Find the halves that belong together.",
    toy: <WordSnapper />,
    stickers: (
      <>
        <WordSticker say="Ja!" meaning="Yes!" rotate={-8} className="xl:absolute xl:left-[7%] xl:top-28">
          <Blossom className="size-24 text-4xl sm:size-28 sm:text-5xl">Ja!</Blossom>
        </WordSticker>
        <WordSticker say="Deutsch" meaning="German, the language" rotate={6} className="xl:absolute xl:right-[4%] xl:top-24">
          <Dots text="Deutsch" className="text-lg sm:text-xl" />
        </WordSticker>
        <WordSticker say="Bitte noch einmal" meaning="Once more, please" rotate={4} className="max-sm:hidden xl:absolute xl:right-[8%] xl:top-[19rem]">
          <PillStack lines={["Bitte", "noch", "einmal"]} className="text-xl sm:text-2xl" />
        </WordSticker>
        <WordSticker say="Echt?" meaning="Really?" rotate={-5} className="max-sm:hidden xl:absolute xl:left-[4%] xl:top-[21rem]">
          <Bubble className="h-20 w-28 text-3xl sm:h-24 sm:w-32 sm:text-4xl">
            <span className="-mt-4 block">Echt?</span>
          </Bubble>
        </WordSticker>
        <WordSticker say="Genau!" meaning="Exactly!" rotate={9} className="xl:absolute xl:left-[9%] xl:top-[34rem]">
          <Burst className="size-24 text-2xl sm:size-32 sm:text-3xl">Genau!</Burst>
        </WordSticker>
        <WordSticker say="Ich liebe dich" meaning="I love you" rotate={-7} className="max-sm:hidden xl:absolute xl:right-[6%] xl:top-[35rem]">
          <Heart className="h-20 w-24 text-lg text-cream sm:h-24 sm:w-28 sm:text-xl">
            <span className="-mt-3 block">Ich liebe dich</span>
          </Heart>
        </WordSticker>
      </>
    ),
  },
  ladder: {
    title: "Climb to Goethe",
    text: "Every word is filed under the exam level that expects it. Pick a step.",
    script: { label: "äöü", body: "The alphabet you know, plus ä, ö, ü and ß. Learn how the letter pairs sound and you can read any word aloud." },
    mascot: <Pretzel className="die-cut w-full" />,
  },
  round: [
    { term: "Ich habe Hunger", meaning: "I'm hungry", hint: "Word for word it is “I have hunger”.", paint: "bg-tangerine" },
    { term: "der Freund", meaning: "Friend", hint: "If she is a woman, it is die Freundin.", paint: "bg-candy" },
    { term: "der Schmetterling", meaning: "Butterfly", hint: "Nouns that end in -ling are almost always der.", paint: "bg-lemon" },
    { term: "Gern geschehen", meaning: "You're welcome", hint: "Word for word it is “gladly happened”.", paint: "bg-leaf" },
    { term: "das Lieblingsessen", meaning: "Favourite food", hint: "Put Lieblings- in front of a noun and it becomes your favourite.", paint: "bg-pop-rose" },
  ],
  goodbye: {
    title: "See you soon",
    say: "Bis bald!",
    meaning: "See you soon!",
    line: "A little every day. Jeden Tag ein bisschen.",
    letterClassName: "text-[clamp(4.5rem,21vw,15rem)]",
    letters: [
      { text: "Bis", rotate: -6, paint: "text-lemon" },
      { text: "bald", rotate: 4, paint: "text-cream" },
      { text: "!", rotate: 9, paint: "text-ink" },
    ],
  },
};
