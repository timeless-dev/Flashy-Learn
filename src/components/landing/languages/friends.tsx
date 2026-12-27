import { CRUST, Pretzel } from "../../art/germany";
import { Onigiri, Panda, Sun, Tiger } from "../../art/illustrations";
import { CREAM, INK, LEMON, TANGERINE } from "../../art/kit";
import type { SignWord } from "../sign-parade";

/** The character, greeting and goodbye that stand for a language on the Wordopus page. */
export interface Friend {
  Art: (p: { className?: string }) => React.ReactNode;
  hello: string;
  helloRoman?: string;
  bye: string;
  byeMeaning: string;
  /** What the character's sign says after hello. Like the motto: keep at it, then play. */
  cheers: SignWord[];
  paws: string;
  /** Poster colour of the language's own card on the Wordopus page. */
  poster: string;
}

export const FRIENDS: Record<string, Friend> = {
  ko: { Art: Tiger, hello: "안녕하세요", helloRoman: "annyeonghaseyo", bye: "또 봐요", byeMeaning: "See you again, in Korean", poster: "bg-tomato text-cream", paws: TANGERINE, cheers: [{ term: "화이팅!", romanization: "hwaiting", meaning: "Go for it!" }, { term: "놀자!", romanization: "nolja", meaning: "Let’s play!" }] },
  ja: { Art: Onigiri, hello: "こんにちは", helloRoman: "konnichiwa", bye: "またね", byeMeaning: "See you, in Japanese", poster: "bg-candy text-ink", paws: CREAM, cheers: [{ term: "がんばれ！", romanization: "ganbare", meaning: "Go for it!" }, { term: "あそぼう！", romanization: "asobō", meaning: "Let’s play!" }] },
  zh: { Art: Panda, hello: "你好", helloRoman: "nǐ hǎo", bye: "拜拜", byeMeaning: "Bye-bye, in Chinese", poster: "bg-leaf text-ink", paws: INK, cheers: [{ term: "加油！", romanization: "jiāyóu", meaning: "Go for it!" }, { term: "一起玩！", romanization: "yìqǐ wán", meaning: "Let’s play!" }] },
  es: { Art: Sun, hello: "¡Hola!", bye: "¡Adiós!", byeMeaning: "Goodbye, in Spanish", poster: "bg-tangerine text-ink", paws: LEMON, cheers: [{ term: "¡Vamos!", meaning: "Let’s go!" }, { term: "¡A jugar!", meaning: "Let’s play!" }] },
  de: { Art: Pretzel, hello: "Hallo!", bye: "Tschüss!", byeMeaning: "Bye, in German", poster: "bg-lemon text-ink", paws: CRUST, cheers: [{ term: "Weiter so!", meaning: "Keep it up!" }, { term: "Spiel mit!", meaning: "Play along!" }] },
};
