import { Fuji, LuckyCat, PaperCrane, Sakura, Sushi } from "../../art/japan";
import { Blossom, Bubble, Burst, Dots, Heart, PillStack } from "../../art/sticker-shapes";
import { KanaBuilder } from "../kana-builder";
import { WordSticker } from "../play-area";
import type { LanguageLanding } from "./types";

export const japanese: LanguageLanding = {
  paint: { hero: "bg-candy text-ink", play: "bg-lemon", hill: "bg-pop-sky", round: "bg-leaf", topics: "bg-tangerine" },
  hero: {
    title: (
      <>
        Japanese
        <br /> that
        <br className="sm:hidden" /> sticks
      </>
    ),
    sticker: (
      <WordSticker
        say="折り鶴"
        meaning="paper crane, a wish for good luck"
        className="absolute -right-3 top-[38%] w-20 sm:-right-8 sm:-top-3 sm:w-28 lg:-right-20 lg:-top-4 lg:w-40 xl:-right-24 xl:w-48"
        bubbleClassName="left-auto right-0 lg:left-1/2 lg:right-auto"
      >
        <PaperCrane className="w-full" />
      </WordSticker>
    ),
    blurb: (cards) => (
      <>
        {cards.toLocaleString("en-US")} cards, from your first <span className="whitespace-nowrap">こんにちは</span> to JLPT N1. Each one comes back just before you’d forget it.
      </>
    ),
    cards: [
      { term: "すし", romanization: "sushi", meaning: "Sushi", paint: "bg-leaf", art: <Sushi className="w-32 sm:w-40" /> },
      { term: "富士山", romanization: "fujisan", meaning: "Mount Fuji", paint: "bg-lemon", art: <Fuji className="w-32 sm:w-40" /> },
      { term: "桜", romanization: "sakura", meaning: "Cherry blossom", paint: "bg-pop-sky", art: <Sakura className="w-28 sm:w-36" /> },
      { term: "まねき猫", romanization: "maneki neko", meaning: "Lucky cat", paint: "bg-tangerine", art: <LuckyCat className="w-24 sm:w-32" /> },
    ],
  },
  play: {
    title: "Build a word",
    text: "Every kana stands for one sound. Look at the picture, find the sounds and put them in order.",
    toy: <KanaBuilder />,
    stickers: (
      <>
        <WordSticker say="はい！" meaning="Yes!" rotate={-8} className="xl:absolute xl:left-[7%] xl:top-28">
          <Blossom fill="#fb9bd0" className="size-24 text-3xl sm:size-28 sm:text-4xl">
            はい！
          </Blossom>
        </WordSticker>
        <WordSticker say="日本語" meaning="the Japanese language" rotate={6} className="xl:absolute xl:right-[5%] xl:top-24">
          <Dots text="日本語" className="text-2xl sm:text-3xl" />
        </WordSticker>
        <WordSticker say="もう一度お願いします" meaning="Once more, please" rotate={4} className="max-sm:hidden xl:absolute xl:right-[8%] xl:top-[19rem]">
          <PillStack lines={["もう一度", "お願い", "します"]} className="text-lg sm:text-xl" />
        </WordSticker>
        <WordSticker say="本当？" meaning="Really?" rotate={-5} className="max-sm:hidden xl:absolute xl:left-[4%] xl:top-[21rem]">
          <Bubble className="h-20 w-28 text-2xl sm:h-24 sm:w-32 sm:text-3xl">
            <span className="-mt-4 block">本当？</span>
          </Bubble>
        </WordSticker>
        <WordSticker say="すごい！" meaning="Wow!" rotate={9} className="xl:absolute xl:left-[9%] xl:top-[34rem]">
          <Burst fill="#ff9500" className="size-24 text-xl sm:size-32 sm:text-2xl">
            すごい！
          </Burst>
        </WordSticker>
        <WordSticker say="大好き" meaning="I love it (or you)" rotate={-7} className="max-sm:hidden xl:absolute xl:right-[6%] xl:top-[35rem]">
          <Heart className="h-20 w-24 text-lg text-cream sm:h-24 sm:w-28 sm:text-2xl">
            <span className="-mt-3 block">大好き</span>
          </Heart>
        </WordSticker>
      </>
    ),
  },
  ladder: {
    title: "Climb to JLPT",
    text: "Every word is filed under the exam level that expects it. N5 is the first step, N1 the top.",
    script: { label: "かな", body: "46 basic sounds, written in two sets of letters. Learn these first and you can read the sound of every word on this page." },
    mascot: <LuckyCat className="die-cut w-full" />,
  },
  round: [
    { term: "お腹すいた", rom: "onaka suita", meaning: "I'm hungry", hint: "お腹 is your stomach, and すいた says it has become empty.", paint: "bg-tangerine" },
    { term: "友達", rom: "tomodachi", meaning: "Friend", hint: "友 is friend. The same “tachi” makes 私 (I) into 私たち (we).", paint: "bg-candy" },
    { term: "電車", rom: "densha", meaning: "Train", hint: "電 is electricity, and 車 is a vehicle.", paint: "bg-lemon" },
    { term: "大好き", rom: "daisuki", meaning: "I love it", hint: "好き is to like, and 大 makes it big.", paint: "bg-pop-rose" },
    { term: "コーヒー", rom: "koohii", meaning: "Coffee", hint: "Katakana, the set for borrowed words. The line makes a sound longer.", paint: "bg-pop-sky" },
  ],
  goodbye: {
    title: "See you",
    say: "またね",
    meaning: "See you!",
    line: "A little every day. 毎日少しずつ。",
    letterClassName: "text-[clamp(4.5rem,21vw,15rem)]",
    letters: [
      { text: "ま", rotate: -8, paint: "text-candy" },
      { text: "た", rotate: 5, paint: "text-lemon" },
      { text: "ね", rotate: -4, paint: "text-cream" },
      { text: "!", rotate: 9, paint: "text-ink" },
    ],
  },
};
