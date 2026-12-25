import { Dumplings, Goldfish, Lantern, TeaBowl } from "../../art/china";
import { Panda } from "../../art/illustrations";
import { Blossom, Bubble, Burst, Dots, Heart, PillStack } from "../../art/sticker-shapes";
import { WordSticker } from "../play-area";
import { ToneBender } from "../tone-bender";
import type { LanguageLanding } from "./types";

export const chinese: LanguageLanding = {
  paint: { hero: "bg-leaf text-ink", play: "bg-pop-sky", hill: "bg-lemon", round: "bg-candy", topics: "bg-pop-rose" },
  hero: {
    title: (
      <>
        Chinese
        <br className="sm:hidden" /> that
        <br /> sticks
      </>
    ),
    sticker: (
      <WordSticker
        say="金鱼"
        meaning="goldfish, a wish for plenty"
        className="absolute -right-9 top-[38%] w-20 sm:-right-4 sm:bottom-0 sm:top-auto sm:w-32 lg:-right-2 lg:w-40 xl:w-52"
        bubbleClassName="left-auto right-0 lg:left-1/2 lg:right-auto"
      >
        <Goldfish className="w-full" />
      </WordSticker>
    ),
    blurb: (cards) => (
      <>
        {cards.toLocaleString("en-US")} cards, from your first <span className="whitespace-nowrap">你好</span> to the top HSK levels. Each one comes back just before you’d forget it.
      </>
    ),
    cards: [
      { term: "熊猫", romanization: "xióngmāo", meaning: "Panda", paint: "bg-lemon", art: <Panda className="w-28 sm:w-36" /> },
      { term: "饺子", romanization: "jiǎozi", meaning: "Dumplings", paint: "bg-candy", art: <Dumplings className="w-32 sm:w-40" /> },
      { term: "灯笼", romanization: "dēnglong", meaning: "Lantern", paint: "bg-pop-sky", art: <Lantern className="w-24 sm:w-32" /> },
      { term: "茶", romanization: "chá", meaning: "Tea", paint: "bg-tangerine", art: <TeaBowl className="w-28 sm:w-36" /> },
    ],
  },
  play: {
    title: "Bend a tone",
    text: "In Chinese the melody is part of the word. Draw it with your finger and hear what you said.",
    toy: <ToneBender />,
    stickers: (
      <>
        <WordSticker say="对！" meaning="That's right!" rotate={-8} className="xl:absolute xl:left-[7%] xl:top-28">
          <Blossom className="size-24 text-4xl sm:size-28">对！</Blossom>
        </WordSticker>
        <WordSticker say="中文" meaning="the Chinese language" rotate={6} className="xl:absolute xl:right-[6%] xl:top-24">
          <Dots text="中文" className="text-3xl sm:text-4xl" />
        </WordSticker>
        <WordSticker say="请再说一遍" meaning="Please say it again" rotate={4} className="max-sm:hidden xl:absolute xl:right-[9%] xl:top-[19rem]">
          <PillStack lines={["请", "再说", "一遍"]} className="text-lg sm:text-xl" />
        </WordSticker>
        <WordSticker say="真的吗？" meaning="Really?" rotate={-5} className="max-sm:hidden xl:absolute xl:left-[4%] xl:top-[21rem]">
          <Bubble className="h-20 w-28 text-xl sm:h-24 sm:w-32 sm:text-2xl">
            <span className="-mt-4 block">真的吗？</span>
          </Bubble>
        </WordSticker>
        <WordSticker say="加油！" meaning="You can do it! (literally add oil)" rotate={9} className="xl:absolute xl:left-[9%] xl:top-[34rem]">
          <Burst className="size-24 text-2xl sm:size-32 sm:text-3xl">加油！</Burst>
        </WordSticker>
        <WordSticker say="我爱你" meaning="I love you" rotate={-7} className="max-sm:hidden xl:absolute xl:right-[6%] xl:top-[35rem]">
          <Heart className="h-20 w-24 text-lg text-cream sm:h-24 sm:w-28 sm:text-2xl">
            <span className="-mt-3 block">我爱你</span>
          </Heart>
        </WordSticker>
      </>
    ),
  },
  ladder: {
    title: "Climb to HSK",
    text: "Every word is filed under its level in the newest HSK word list. Pick a step.",
    script: { label: "拼音", body: "Pinyin writes Chinese sounds in Latin letters with a mark for the tone. Learn it first and you can say every word on this page." },
    mascot: <Panda className="die-cut w-full" />,
  },
  round: [
    { term: "我饿了", rom: "wǒ è le", meaning: "I'm hungry", hint: "了 at the end says something has changed: now I am.", paint: "bg-tangerine" },
    { term: "朋友", rom: "péngyou", meaning: "Friend", hint: "Add 男 (man) in front and it is a boyfriend: 男朋友.", paint: "bg-leaf" },
    { term: "火车", rom: "huǒchē", meaning: "Train", hint: "火 is fire, and 车 is a vehicle.", paint: "bg-lemon" },
    { term: "手机", rom: "shǒujī", meaning: "Mobile phone", hint: "手 is hand, and 机 is machine.", paint: "bg-pop-sky" },
    { term: "咖啡", rom: "kāfēi", meaning: "Coffee", hint: "Borrowed for its sound. Both characters start with a little mouth: 口.", paint: "bg-pop-rose" },
  ],
  goodbye: {
    title: "See you again",
    say: "再见！",
    meaning: "See you again!",
    line: "A little every day. 每天一点点。",
    letters: [
      { text: "再", rotate: -8, paint: "text-lemon" },
      { text: "见", rotate: 5, paint: "text-cream" },
      { text: "!", rotate: 9, paint: "text-ink" },
    ],
  },
};
