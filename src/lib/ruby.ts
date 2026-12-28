// Japanese in lessons is written with a space between its words and the reading of every kanji in braces:
// "{私|わたし} は {学生|がくせい} です。" The spaces give the romaji, the braces the small kana above the kanji.
// Chinese is written with the same spaces. The site puts the pinyin of every word in braces before it is shown:
// "{我|wǒ} {是|shì} {学生|xuésheng}。" (src/lib/chinese.ts). Other languages have neither, so their text goes through unchanged.

import { kanaToRomaji, type RubyPart } from "./japanese.ts";

const RUBY = /\{([^{}|]+)\|([^{}|]+)\}/g;
const JAPANESE = /[\u3041-\u3096\u30a1-\u30fc]/;
const PINYIN = /\{[^{}|]+\|[^{}|\u3041-\u30fc]+\}/;

/** Text of our Japanese lessons, which says how it is read. */
export const isKanaText = (text: string) => JAPANESE.test(text);

/** Text of our Chinese lessons, with the pinyin of its words. */
export const isPinyinText = (text: string) => PINYIN.test(text) && !isKanaText(text);

/** The text as it is written: 私は学生です。 In a cell like "after a noun" the spaces stay. */
export function plainText(text: string): string {
  if (!isKanaText(text) && !isPinyinText(text)) return text;
  const bare = text.replace(RUBY, "$1");
  return /[A-Za-z]/.test(bare) ? bare : bare.replace(/\s+/g, "");
}

/** The words of a lesson text. There may be no space after 。 and ，, and a reading in braces can have one inside: {李明|Lǐ Míng}. */
export const wordsOf = (text: string) => text.trim().split(/\s+(?![^{}]*\})|(?<=[、，。！？：；」”])(?=[^\s、，。！？：；」”])/);

/** The text in kana, with its spaces: わたし は がくせい です。 */
export const kanaText = (text: string) => text.replace(RUBY, "$2");

/** How the text is said: watashi wa gakusei desu. A kanji is never a particle, so 歯 stays ha: the mark keeps it from being read as wa. */
export const romajiOf = (text: string) =>
  kanaToRomaji(text.replace(RUBY, (_, __, kana: string) => (/^[はへ]$/.test(kana) ? `${kana}\u200b` : kana))).replace(/\u200b/g, "").replace(/\.$/, "");

const SIGNS: Record<string, string> = { "，": ",", "、": ",", "。": ".", "？": "?", "！": "!", "：": ":", "；": ";", "“": "“", "”": "”", "（": "(", "）": ")" };

/** How Chinese is said: wǒ shì xuésheng */
export const pinyinOf = (text: string) =>
  text
    .replace(RUBY, " $2 ")
    .replace(/[，、。？！：；（）]/g, (c) => `${SIGNS[c]} `)
    .replace(/\s+/g, " ")
    .replace(/ (?=[,.?!:;)”])|(?<=[(“]) /g, "")
    .trim()
    .replace(/\.$/, "");

/** The text in pieces, each with the reading that belongs above it. */
export function rubyParts(text: string): RubyPart[] {
  const out: RubyPart[] = [];
  let at = 0;
  const add = (piece: string) => {
    const shown = /[A-Za-z]/.test(plainText(text)) ? piece : piece.replace(/\s+/g, "");
    if (shown) out.push({ text: shown, ruby: null });
  };
  for (const m of text.matchAll(RUBY)) {
    add(text.slice(at, m.index));
    out.push({ text: m[1], ruby: m[2] });
    at = m.index + m[0].length;
  }
  add(text.slice(at));
  return out;
}
