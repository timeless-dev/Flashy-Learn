// How the words of our Chinese lessons are said. Used by the readings script and by content:check.
import { createRequire } from "node:module";
import { isHan, splitPinyin, toneOf } from "../src/lib/chinese.ts";

const require = createRequire(import.meta.url);

/** Names and words that a dictionary writes in another way, or that stand for the more common of two readings. */
const FIXED = {
  的: "de", 得: "de", 地: "de", 着: "zhe", 看: "kàn", 北京人: "Běijīngrén", 上海人: "Shànghǎirén", 地方: "dìfang", 了: "le", 过: "guo", 还: "hái", 只: "zhǐ", 长: "cháng", 好: "hǎo", 都: "dōu", 要: "yào", 教: "jiāo", 为: "wèi", 种: "zhǒng", 一: "yī", 不: "bù",
  王芳: "Wáng Fāng", 李明: "Lǐ Míng", 汤姆: "Tāngmǔ", 安娜: "Ānnà", 大卫: "Dàwèi", 小美: "Xiǎoměi", 小雨: "Xiǎoyǔ", 王: "Wáng", 李: "Lǐ", 张: "zhāng", 陈: "Chén", 刘: "Liú",
  北京: "Běijīng", 上海: "Shànghǎi", 广州: "Guǎngzhōu", 成都: "Chéngdū", 西安: "Xī'ān", 杭州: "Hángzhōu", 长城: "Chángchéng", 美国: "Měiguó", 英国: "Yīngguó", 法国: "Fǎguó", 日本: "Rìběn", 韩国: "Hánguó", 德国: "Déguó",
  中国人: "Zhōngguórén", 美国人: "Měiguórén", 英国人: "Yīngguórén", 法国人: "Fǎguórén", 日本人: "Rìběnrén", 韩国人: "Hánguórén", 德国人: "Déguórén", 英语: "Yīngyǔ", 日语: "Rìyǔ", 法语: "Fǎyǔ",
};

/** Counts how each word is read, and gives the reading it has nearly every time. */
export function dictionary() {
  const all = new Map();
  return {
    has: (word) => all.has(word),
    add(word, reading, weight = 1) {
      const r = all.get(word) ?? all.set(word, new Map()).get(word);
      r.set(reading, (r.get(reading) ?? 0) + weight);
    },
    /** `sure`: the share of cases the most common reading needs. */
    get(word, sure = 0.75) {
      const r = all.get(word);
      if (!r) return null;
      const total = [...r.values()].reduce((a, b) => a + b, 0);
      const [best, n] = [...r].sort((a, b) => b[1] - a[1])[0];
      return n / total >= sure ? best : null;
    },
  };
}

/** The words of the cards and of their example sentences, matched with their pinyin one character at a time. */
export function learnChinese(cards, list = cards) {
  const dict = dictionary();
  for (const c of cards) if (c.romanization) dict.add(c.term, c.romanization.toLowerCase(), 3);
  for (const c of list) {
    const chars = [...c.example].filter(isHan);
    let i = 0;
    const words = (c.example_romanization ?? "").toLowerCase().split(/[^\p{L}\p{M}'’]+/u).filter(Boolean);
    const parts = splitPinyin(words.join(" "), chars.length);
    if (!parts) continue;
    for (const w of words) {
      let n = 0;
      for (let l = 0; i + n < parts.length && l < w.replace(/['’]/g, "").length; n++) l += parts[i + n].length;
      dict.add(chars.slice(i, i + n).join(""), w);
      i += n;
    }
  }
  return dict;
}

const join = (syllables) => syllables.reduce((out, s) => out + (out && /^[aoeāáǎàōóǒòēéěè]/.test(s) ? "'" : "") + s, "");

/** One syllable per character, for a word that is on no card. */
function spelled(word) {
  const { pinyin } = require("pinyin-pro");
  const chars = [...word];
  const s = pinyin(word, { type: "array", toneSandhi: false });
  chars.forEach((c, i) => {
    if (!s[i + 1]) return;
    // 听不懂, 看得见: the small word in the middle is light.
    if (i && chars.length > 2 && c === "不") s[i] = "bu";
    else if (i && chars.length > 2 && c === "得") s[i] = "de";
    else if (c === "不") s[i] = toneOf(s[i + 1]) === 4 ? "bú" : "bù";
    else if (c === "一" && !(i && /[第十百千零一二三四五六七八九]/.test(chars[i - 1]))) s[i] = toneOf(s[i + 1]) === 4 ? "yí" : "yì";
  });
  if (chars.at(-1) === "们") s[s.length - 1] = "men";
  // Long numbers are written in groups: sānbǎi sìshí, yìbǎi líng wǔ.
  if (/^[零一二两三四五六七八九十百千万亿]+$/.test(word)) {
    let from = 0;
    return [...word.matchAll(/零|[^百千万亿零]*[百千万亿]+|[^百千万亿零]+$/g)].map(([group]) => join(s.slice(from, (from += [...group].length)))).join(" ");
  }
  return join(s);
}

/**
 * The pinyin of every word in these lesson texts. `guessed` are the words on no card, for somebody to look at, and
 * `unsure` those with more than one reading, which the lesson has to give itself.
 */
export function chineseWords(cards, texts) {
  const own = new Map();
  for (const c of cards) if (c.romanization && c.type !== "grammar") own.set(c.term, (own.get(c.term) ?? new Set()).add(c.romanization));
  const dict = learnChinese(cards);
  const [words, guessed, unsure] = [{}, [], []];
  for (const word of new Set(texts.flatMap((t) => t.replace(/\{[^{}]*\}/g, " ").match(/\p{Script=Han}+/gu) ?? []))) {
    const readings = [...(own.get(word) ?? [])];
    if (FIXED[word]) words[word] = FIXED[word];
    else if (readings.length === 1) words[word] = readings[0];
    else if (readings.length) unsure.push(word);
    else {
      words[word] = (/[百千万零]./.test(word) ? null : dict.get(word, 0.75)) ?? spelled(word);
      guessed.push(word);
    }
  }
  return { words, guessed, unsure };
}
