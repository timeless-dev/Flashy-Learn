// How words and levels are shown, for every language.

import { kanaToRomaji } from "./japanese.ts";
import type { RomanizationMode } from "./progress/types";
import { fold } from "./utils.ts";

/** What a level is called on its badge: "Level 3" → 3, "N5" → N5, "Level 7–9" → 7–9. */
export function levelBadge(level: { name: string; sort_order: number }): string {
  if (/^[A-Z]\d$/.test(level.name)) return level.name;
  return /\d+(?:[-–]\d+)?/.exec(level.name)?.[0] ?? String(level.sort_order);
}

/**
 * Whether to show the romanization that goes with a word. Languages in Latin letters keep a word's other forms in that
 * field instead ("die Hunde"), which would give the answer away: those wait for the answer, whatever the setting.
 */
export function showsRomanization(mode: RomanizationMode, hasRomanization: boolean, answered: boolean): boolean {
  if (!hasRomanization) return answered;
  return mode === "always" || (mode === "after-reveal" && answered);
}

const ARTICLE = /^(?:der|die|das|sich|el|la|los|las|un|una)\s+(?=\S)/i;
const SMALL_KANA = /[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]/;

/** The first letter, character or kana of a word, as a hint. */
export function firstHint(card: { term: string; pronunciation: string | null }, lang: string): string | null {
  const source = lang === "ja" ? (card.pronunciation ?? card.term) : lang === "de" || lang === "es" ? card.term.replace(ARTICLE, "") : card.term;
  const chars = [...source.replace(/^[^\p{L}\p{N}]+/u, "")];
  if (!chars.length) return null;
  return lang === "ja" && chars[1] && SMALL_KANA.test(chars[1]) ? chars[0] + chars[1] : chars[0];
}

const SIZES = ["text-xl sm:text-3xl", "text-2xl sm:text-3xl", "text-3xl sm:text-4xl", "text-4xl sm:text-5xl", "text-5xl sm:text-6xl", "text-6xl sm:text-7xl"];

/** Type size for a word on its card, so that long ones still fit a phone. */
export function termSize(term: string, lang: string): string {
  if (lang === "es" || lang === "de") {
    // Lines break at spaces, so the longest word decides.
    const longest = Math.max(...term.split(/\s+/).map((w) => [...w].length));
    const size = longest <= 6 ? 4 : longest <= 9 ? 3 : longest <= 12 ? 2 : longest <= 16 ? 1 : 0;
    return SIZES[term.length > 26 ? Math.min(size, 2) : size];
  }
  const n = [...term].length;
  if (lang === "ja" || lang === "zh") return SIZES[n <= 3 ? 5 : n <= 4 ? 4 : n <= 6 ? 3 : 2];
  return SIZES[n <= 3 ? 5 : n <= 6 ? 4 : n <= 10 ? 3 : 2];
}

/** A lesson title in the big letters. A long Japanese word has no place to break, so it gets smaller ones on a phone. */
export const titleSize = (title: string) => (/[\u3040-\u30ff\u4e00-\u9fff]{7}/.test(title) ? "text-4xl wrap-break-word sm:text-6xl" : "text-5xl sm:text-6xl");

// One kanji on its own often has several readings (方: hou or kata), and so do these words.
const UNSURE_READING = new Set("今日 明日 昨日 一日 二日 上手 下手 人気 市場 大人 一人 二人 一昨日 今朝 上る 下りる 開く 空く 止める 辛い 汚れる 行う 入る 出る 生物 色紙 大勢 十分 何時 何人 何日 最中 仮名 寒気 風車 見物 末期 表 裏".split(" "));

// Chinese characters with more than one reading (看: kàn, but kān for keeping an eye on). On its own a voice always
// picks the usual one, so the others are said with a character that only has that sound, or in a word that fixes it.
const SOUND_LIKE = new Map(
  (
    "看 kān 刊|好 hào 浩|还 hái 孩|还 huán 环|只 zhī 枝|只 zhǐ 纸|得 de 的|得 dé 德|得 děi 总得|得了 deliǎo 做得了|长 cháng 常|长 zhǎng 掌|着 zháo 着火|地 de 的|地 dì 弟|" +
    "行 xíng 形|行 háng 航|种 zhǒng 肿|种 zhòng 众|为 wèi 胃|为 wéi 维|干 gān 甘|干 gàn 赣|中 zhōng 钟|中 zhòng 众|重 zhòng 众|重 chóng 虫|结果 jiēguǒ 接果|结 jié 节|结 jiē 接|" +
    "空 kòng 控|数 shù 树|数 shǔ 鼠|转 zhuàn 赚|倒 dào 到|倒 dǎo 岛|当 dàng 荡|量 liáng 粮|量 liàng 亮|待 dāi 呆|待 dài 带|落 luò 骆|落 là 辣|背 bēi 杯|背 bèi 贝|冲 chōng 充|冲 chòng 铳|" +
    "调 tiáo 条|调 diào 掉|系 jì 记|系 xì 戏|处 chǔ 楚|处 chù 触|炸 zhá 闸|炸 zhà 榨|扇 shān 山|扇 shàn 善|划 huá 滑|划 huà 画|吐 tǔ 土|吐 tù 兔|散 sǎn 伞|露 lòu 漏|露 lù 路|卷 juàn 倦|" +
    "教 jiāo 交|血 xiě 写|薄 báo 雹|涨 zhǎng 掌|挣 zhèng 证|差 chà 岔|弹 tán 谈|占 zhàn 站|朝 cháo 潮|盛 chéng 成|扎 zhā 渣|撒 sǎ 洒|曲 qǔ 取|折 zhé 哲|削 xiāo 消|咽 yàn 燕|磨 mó 魔|翘 qiào 俏|" +
    "塞 sāi 腮|粘 zhān 沾|铺 pū 扑|传 chuán 船|漂 piāo 飘|率 lǜ 律|叉 chā 插|以……为 yǐ……wéi 以，维"
  )
    .split("|")
    .map((line) => line.split(" ") as [string, string, string])
    .map(([term, pinyin, say]) => [`${term} ${pinyin}`, say]),
);
const MIXED_READING = new Set([...SOUND_LIKE.keys()].map((k) => k.split(" ")[0]));

const bare = (term: string) => term.replace(/^[〜～~…]+|[〜～~…]+$/g, "").replace(/[（(][^）)]*[）)]/g, "").trim();

/** True for a Japanese or Chinese word that can be read in more than one way, so that hearing it isn't enough without the card. */
export function mixedReading(term: string, lang: string): boolean {
  const word = bare(term);
  if (lang === "zh") return MIXED_READING.has(word);
  return lang === "ja" && (/^\p{Script=Han}$/u.test(word) || UNSURE_READING.has(word));
}

/** The text to read aloud for a word: grammar patterns ("ir a + infinitivo") without their signs, and words with more than one reading in the card's own. */
export function spokenTerm(card: { term: string; pronunciation?: string | null; romanization?: string | null }, lang: string): string {
  if (lang === "es" || lang === "de") return card.term.split(/\s*[…/]\s*|\s+\+\s+/).map((part) => part.replace(/^[,\s]+|[,\s]+$/g, "")).filter((part) => /\p{L}/u.test(part)).join(", ") || card.term;
  if (lang !== "ja" && lang !== "zh") return card.term;
  const word = bare(card.term) || card.term;
  if (lang === "zh") {
    const pinyin = (card.romanization ?? card.pronunciation ?? "").toLowerCase().replace(/\s+/g, "").replace(/^…+|…+$/g, "");
    return SOUND_LIKE.get(`${word} ${pinyin}`) ?? word.replace(/[，,]?…+[，,]?/g, "，");
  }
  if (card.pronunciation && ([...word].length === 1 || UNSURE_READING.has(word))) return bare(card.pronunciation.replace(/\s+/g, "")) || word;
  return word.replace(/[、，・]?[〜～~…]+[、，]?/g, "、");
}

const UMLAUT: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue" };

/** A test for the word list's search box: accents, the spaces in pinyin and romaji, kana for kanji words, and ae, oe, ue for umlauts all find their word. */
export function searcher(query: string, lang: string): (card: { term: string; meaning: string; romanization: string | null }) => boolean {
  const q = fold(query.trim());
  if (!q) return () => true;
  const asian = lang === "ja" || lang === "zh";
  const joined = (s: string) => fold(s).replace(/[\s'’·-]+/g, "");
  const typed = joined(q);
  const kana = lang === "ja" && /^[\p{Script=Hiragana}\p{Script=Katakana}ー\s]+$/u.test(q) ? joined(kanaToRomaji(q)) : null;
  return ({ term, meaning, romanization }) =>
    fold(term).includes(q) ||
    fold(meaning).includes(q) ||
    fold(romanization ?? "").includes(q) ||
    (asian && !!typed && joined(romanization ?? "").includes(typed)) ||
    (!!kana && joined(romanization ?? "").includes(kana)) ||
    (lang === "de" && fold(term.toLowerCase().replace(/[äöü]/g, (c) => UMLAUT[c])).includes(q));
}
