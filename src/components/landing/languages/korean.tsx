import { Bibimbap, Gimbap, Magpie, Persimmon, Tiger } from "../../art/illustrations";
import { Blossom, Bubble, Burst, Dots, Heart, PillStack } from "../../art/sticker-shapes";
import { WordSticker } from "../play-area";
import { SyllableSpinner } from "../syllable-spinner";
import type { LanguageLanding } from "./types";

export const korean: LanguageLanding = {
  hero: {
    title: (
      <>
        Korean
        <br className="sm:hidden" /> that
        <br /> sticks
      </>
    ),
    sticker: (
      <WordSticker
        say="까치"
        meaning="magpie, the bringer of good news"
        className="absolute -right-3 top-[36%] w-24 sm:bottom-1 sm:right-0 sm:top-auto sm:w-36 lg:right-4 lg:w-48"
        bubbleClassName="left-auto right-0 lg:left-1/2 lg:right-auto"
      >
        <Magpie className="w-full" />
      </WordSticker>
    ),
    blurb: (cards) => `${cards.toLocaleString("en-US")} cards, from your first 안녕 to the TOPIK exam. Each one comes back just before you’d forget it.`,
    cards: [
      { term: "호랑이", romanization: "ho-rang-i", meaning: "Tiger", paint: "bg-candy", art: <Tiger className="w-28 sm:w-36" /> },
      { term: "비빔밥", romanization: "bi-bim-bap", meaning: "Mixed rice", paint: "bg-leaf", art: <Bibimbap className="w-32 sm:w-40" /> },
      { term: "김밥", romanization: "gim-bap", meaning: "Seaweed roll", paint: "bg-tangerine", art: <Gimbap className="w-32 sm:w-40" /> },
      { term: "감", romanization: "gam", meaning: "Persimmon", paint: "bg-lemon", art: <Persimmon className="w-24 sm:w-32" /> },
    ],
  },
  play: {
    title: "Spin a syllable",
    text: "Korean letters stack into blocks: a consonant, a vowel, sometimes one more underneath. Turn them and see what you can read.",
    toy: <SyllableSpinner />,
    stickers: (
      <>
        <WordSticker say="네" meaning="Yes!" rotate={-8} className="xl:absolute xl:left-[7%] xl:top-28">
          <Blossom className="size-24 text-4xl sm:size-28">네!</Blossom>
        </WordSticker>
        <WordSticker say="한국어" meaning="the Korean language" rotate={6} className="xl:absolute xl:right-[5%] xl:top-24">
          <Dots text="한국어" className="text-2xl sm:text-3xl" />
        </WordSticker>
        <WordSticker say="천천히 말해 주세요" meaning="Please speak slowly" rotate={4} className="max-sm:hidden xl:absolute xl:right-[9%] xl:top-[19rem]">
          <PillStack lines={["천천히", "말해", "주세요"]} className="text-lg sm:text-xl" />
        </WordSticker>
        <WordSticker say="진짜?" meaning="Really?" rotate={-5} className="max-sm:hidden xl:absolute xl:left-[4%] xl:top-[21rem]">
          <Bubble className="h-20 w-28 text-2xl sm:h-24 sm:w-32 sm:text-3xl">
            <span className="-mt-4 block">진짜?</span>
          </Bubble>
        </WordSticker>
        <WordSticker say="대박" meaning="Awesome! (literally a jackpot)" rotate={9} className="xl:absolute xl:left-[9%] xl:top-[34rem]">
          <Burst className="size-24 text-2xl sm:size-32 sm:text-3xl">대박!</Burst>
        </WordSticker>
        <WordSticker say="사랑해" meaning="I love you" rotate={-7} className="max-sm:hidden xl:absolute xl:right-[6%] xl:top-[35rem]">
          <Heart className="h-20 w-24 text-lg text-cream sm:h-24 sm:w-28 sm:text-2xl">
            <span className="-mt-3 block">사랑해</span>
          </Heart>
        </WordSticker>
      </>
    ),
  },
  ladder: {
    title: "Climb to TOPIK",
    text: "Every word is filed under the exam level that expects it. Pick a step.",
    script: { label: "한글", body: "24 basic letters that stack into blocks. Learn these first and you can sound out any word on this page." },
    mascot: <Tiger className="die-cut w-full" />,
  },
  round: [
    { term: "배고파", rom: "bae-go-pa", meaning: "I'm hungry", hint: "배 is your stomach, and 고프다 is to be empty.", paint: "bg-tangerine" },
    { term: "친구", rom: "chin-gu", meaning: "Friend", hint: "Say it to someone your own age.", paint: "bg-candy" },
    { term: "비빔밥", rom: "bi-bim-bap", meaning: "Mixed rice", hint: "비비다 is to mix, and 밥 is rice.", paint: "bg-lemon" },
    { term: "사랑", rom: "sa-rang", meaning: "Love", hint: "Add 해 and you get 사랑해, “I love you”.", paint: "bg-pop-rose" },
    { term: "커피", rom: "keo-pi", meaning: "Coffee", hint: "Borrowed from English. Korean has no F, so it uses ㅍ.", paint: "bg-pop-sky" },
  ],
  goodbye: {
    title: "See you again",
    say: "또 봐요",
    meaning: "See you again!",
    line: "A little every day. 조금씩 매일.",
    letters: [
      { text: "또", rotate: -8, paint: "text-candy" },
      { text: "봐", rotate: 5, paint: "text-lemon" },
      { text: "요", rotate: -4, paint: "text-cream" },
      { text: "!", rotate: 9, paint: "text-ink" },
    ],
  },
};
