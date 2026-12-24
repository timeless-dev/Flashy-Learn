import { Onigiri, Panda, Sun, Tiger } from "../../art/illustrations";

/** The character, greeting and goodbye that stand for a language on the Flashy page. */
export interface Friend {
  Art: (p: { className?: string }) => React.ReactNode;
  hello: string;
  helloRoman?: string;
  bye: string;
  byeMeaning: string;
  /** Card colour, readable with ink text. */
  paint: string;
}

export const FRIENDS: Record<string, Friend> = {
  ko: { Art: Tiger, hello: "안녕하세요", helloRoman: "annyeonghaseyo", bye: "또 봐요", byeMeaning: "See you again, in Korean", paint: "bg-lemon" },
  ja: { Art: Onigiri, hello: "こんにちは", helloRoman: "konnichiwa", bye: "またね", byeMeaning: "See you, in Japanese", paint: "bg-tomato" },
  zh: { Art: Panda, hello: "你好", helloRoman: "nǐ hǎo", bye: "拜拜", byeMeaning: "Bye-bye, in Chinese", paint: "bg-leaf" },
  es: { Art: Sun, hello: "¡Hola!", bye: "¡Adiós!", byeMeaning: "Goodbye, in Spanish", paint: "bg-pop-sky" },
};
