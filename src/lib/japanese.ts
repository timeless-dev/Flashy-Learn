// Japanese readings. Cards store kana with spaces between words and particles
// ("わたし は みず を のみます。"); romaji and furigana are worked out from that.

const ROMAJI: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o", か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so", た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no", は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo", や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro", わ: "wa", ゐ: "i", ゑ: "e", を: "o", ん: "n",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go", ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do", ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po", ゔ: "vu",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o", ゃ: "ya", ゅ: "yu", ょ: "yo", ゎ: "wa",
  // Sounds borrowed from other languages; the regular combinations (きゃ, しゅ…) are built below.
  ふぁ: "fa", ふぃ: "fi", ふぇ: "fe", ふぉ: "fo", ふゅ: "fyu", うぃ: "wi", うぇ: "we", うぉ: "wo",
  ゔぁ: "va", ゔぃ: "vi", ゔぇ: "ve", ゔぉ: "vo", てぃ: "ti", でぃ: "di", とぅ: "tu", どぅ: "du", てゅ: "tyu", でゅ: "dyu",
  しぇ: "she", じぇ: "je", ちぇ: "che", つぁ: "tsa", つぃ: "tsi", つぇ: "tse", つぉ: "tso", くぁ: "kwa", くぃ: "kwi", くぇ: "kwe", くぉ: "kwo", いぇ: "ye",
};
for (const k of "きぎにひびぴみり") {
  const c = ROMAJI[k].slice(0, -1);
  Object.assign(ROMAJI, { [`${k}ゃ`]: `${c}ya`, [`${k}ゅ`]: `${c}yu`, [`${k}ょ`]: `${c}yo` });
}
for (const [k, c] of [["し", "sh"], ["ち", "ch"], ["じ", "j"], ["ぢ", "j"]]) {
  Object.assign(ROMAJI, { [`${k}ゃ`]: `${c}a`, [`${k}ゅ`]: `${c}u`, [`${k}ょ`]: `${c}o` });
}

const PUNCTUATION: Record<string, string> = {
  "。": ".", "、": ",", "！": "!", "？": "?", "「": '"', "」": '"', "『": '"', "』": '"', "（": "(", "）": ")", "・": " ", "〜": "~", "～": "~", "：": ":", "　": " ", "…": "…",
};
const PARTICLES: Record<string, string> = { は: "wa", へ: "e", を: "o" };

const toHiragana = (text: string) => text.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

export const isKana = (ch: string) => /[\u3041-\u309f\u30a0-\u30ff]/.test(ch);

/** Kana in the beats they are said in: きょう → きょ, う. */
export function moras(kana: string): string[] {
  const out: string[] = [];
  for (const ch of kana) {
    if (/[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]/.test(ch) && out.length && isKana(out[out.length - 1])) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

function wordToRomaji(word: string): string {
  const bare = word.replace(/[、。！？「」『』（）…]/g, "");
  if (PARTICLES[bare]) return word.replace(bare, PARTICLES[bare]).replace(/[、。！？「」『』（）…]/g, (c) => PUNCTUATION[c]);
  return kanaSound(word);
}

/** The sound of kana inside a word, where は is always ha: は → ha, きょ → kyo. */
export function kanaSound(word: string): string {
  let out = "";
  let double = false;
  let afterN = false;
  for (const mora of moras(word)) {
    const m = toHiragana(mora);
    if (m === "っ") {
      double = true;
      continue;
    }
    let r = m === "ー" ? (/[aiueo]$/.exec(out)?.[0] ?? "-") : ROMAJI[m];
    // An unusual small-kana pair: read the two parts one after the other.
    if (r === undefined && m.length > 1) r = [...m].map((k) => ROMAJI[k] ?? k).join("");
    if (r === undefined) r = PUNCTUATION[m] ?? m;
    if (double) {
      if (r.startsWith("ch")) r = `t${r}`;
      else if (/^[bcdfghjklmpqrstvwz]/.test(r)) r = r[0] + r;
      double = false;
    }
    // こんや is kon'ya, こにゃ is konya.
    if (afterN && /^[aiueoy]/.test(r)) r = `'${r}`;
    afterN = m === "ん";
    out += r;
  }
  return out;
}

/** Hepburn, with long vowels written as the kana are: がっこう → gakkou. */
export function kanaToRomaji(kana: string): string {
  // Punctuation separates words too, so that a particle in front of it is still read as one: は、みず → wa, mizu.
  const words = kana.replace(/([、。！？」』）]+)(?=[^、。！？」』）…\s])/g, "$1 ").replace(/([^\s「『（])(?=[「『（])/g, "$1 ");
  // は is a word of its own (tooth, leaf, blade) when a particle comes after it: は を みがく → ha o migaku.
  const list = words.trim().split(/\s+/);
  const noun = (i: number) => {
    const [before = "", after = ""] = [list[i - 1], list[i + 1]];
    if (/^[がをでも]$/.test(after)) return true;
    // "いち は に" can be "one is two", and "で は の" belongs together.
    return (after === "に" && before === "の") || (after === "の" && !/^[でにと]$/.test(before));
  };
  return list.map((w, i) => (w === "は" && noun(i) ? "ha" : wordToRomaji(w))).join(" ");
}

/** Every kana of a reading with its sound. A は or へ that is a particle in it gets the particle's; the romaji decides when it is all there is (歯 is ha, 〜は is wa). */
export function kanaSounds(reading: string, romanization?: string | null): { kana: string; sound: string }[] {
  const words = reading.trim().split(/\s+/);
  const romaji = words.length === 1 ? [romanization ?? kanaSound(words[0])] : kanaToRomaji(reading).split(" ");
  return words.flatMap((word, i) => {
    const parts = moras(word).filter((m) => isKana(m[0]));
    if (parts.length === 1 && words.length === romaji.length) return [{ kana: parts[0], sound: romaji[i].replace(/[^a-z']/g, "") }];
    return parts.map((m) => ({ kana: m, sound: kanaSound(m) }));
  });
}

/** The reading without the spaces that separate its words. */
export const plainReading = (reading: string) => reading.replace(/\s+/g, "");

const NEEDS_READING = /[\u3400-\u4dbf\u4e00-\u9fff々〆ヶ0-9０-９A-Za-zＡ-Ｚａ-ｚ%％]/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export interface RubyPart {
  text: string;
  ruby: string | null;
}

/** Puts the reading over the kanji it belongs to, using the kana in the text as anchors. Null when they don't fit. */
export function furigana(text: string, reading: string): RubyPart[] | null {
  const parts: { text: string; needs: boolean }[] = [];
  for (const ch of text) {
    const needs = NEEDS_READING.test(ch);
    const last = parts[parts.length - 1];
    if (last && last.needs === needs) last.text += ch;
    else parts.push({ text: ch, needs });
  }
  // The spaces in the reading decide unclear cases (母は花 = はは は はな), so try to respect them first.
  for (const group of ["([^\\s。、！？]+?)", "([^。、！？]+?)"]) {
    const pattern = parts.map((p) => (p.needs ? group : [...p.text.replace(/\s+/g, "")].map(escape).join("\\s*"))).join("\\s*");
    const m = new RegExp(`^\\s*${pattern}\\s*$`).exec(reading);
    if (!m) continue;
    let i = 1;
    return parts.map((p) => {
      if (!p.needs) return { text: p.text, ruby: null };
      const ruby = plainReading(m[i++]);
      return { text: p.text, ruby: ruby === p.text ? null : ruby };
    });
  }
  return null;
}
