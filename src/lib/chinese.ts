// Pinyin helpers: one syllable per character, and its tone.

const MARKS: Record<string, [string, number]> = {};
for (const [plain, marked] of Object.entries({ a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ", n: " ńňǹ" })) {
  [...marked].forEach((c, i) => (MARKS[c] = [plain, i + 1]));
}

/** 1–4, or 0 for the neutral tone. */
export function toneOf(syllable: string): number {
  for (const c of syllable.toLowerCase()) if (MARKS[c]) return MARKS[c][1];
  return 0;
}

const plain = (s: string) => [...s.toLowerCase()].map((c) => MARKS[c]?.[0] ?? c).join("");
const SYLLABLE =
  /^(?:(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:iang|iong|uang|ang|eng|ing|ong|iao|ian|uai|uan|üan|iu|ia|ie|in|ua|ue|uo|ui|un|üe|ün|ai|ei|ao|ou|an|en|a|o|e|i|u|ü)|er|r)$/;
/** Interjections (嗯 ńg, 呣 m̀) have no vowel and always stand alone. */
const HUM = /^(?:m|n|ng|hm|hng)$/;

/** Splits "péngyou" into ["péng", "you"]. Null when it can't be cut into exactly `count` syllables. */
export function splitPinyin(pinyin: string, count: number): string[] | null {
  const chunks = pinyin.trim().split(/[\s“”"‘()（）《》「」、'’\-·,，.。!！?？;；:：…]+/).filter(Boolean);
  // Every way to cut each chunk. Inside a chunk a new syllable starts with a consonant (otherwise pinyin writes an apostrophe).
  const cuts = (s: string): string[][] => {
    if (!s) return [[]];
    const out: string[][] = [];
    for (let n = Math.min(6, s.length); n > 0; n--) {
      const rest = s.slice(n);
      if (!SYLLABLE.test(plain(s.slice(0, n))) || (rest && /^[aeiouü]/.test(plain(rest)))) continue;
      for (const r of cuts(rest)) out.push([s.slice(0, n), ...r]);
    }
    return out;
  };
  let all: string[][] = [[]];
  for (const chunk of chunks) {
    const options = HUM.test(plain(chunk)) ? [[chunk]] : cuts(chunk);
    all = all.flatMap((a) => options.map((o) => [...a, ...o])).filter((a) => a.length <= count);
  }
  const fits = all.filter((a) => a.length === count);
  // Prefer the cut whose syllables all carry a tone mark, then the longest first syllables (found first).
  return fits.sort((a, b) => a.filter((s) => toneOf(s) === 0).length - b.filter((s) => toneOf(s) === 0).length)[0] ?? null;
}

export const isHan = (ch: string) => /[\u3400-\u4dbf\u4e00-\u9fff]/.test(ch);

const WORD = /\{([^{}|]+)\|([^{}|]+)\}|[\u3400-\u4dbf\u4e00-\u9fff]+/g;
/** 一 before these is a number in a row (一月, January), so it keeps its own tone. */
const COUNTED = /^(?:月|号|日|楼|班|路|年级)/;

/** Things something can be on. After them 上 is light (桌子上 zhuōzi shang); elsewhere it is a verb or "last" (上课, 上个月). */
const SURFACE = /(?:世界|桌子|椅子|箱子|盒子|本子|架子|柜子|墙|沙发|车|床|门|脸|嘴|网站|纸|冰箱|黑板|飞机|地铁|路|街|身|手|地|山|书|手机|地图|蛋糕|船|树|菜单|日历|衣服|头)$/;

/**
 * Puts the pinyin of every word of a lesson text in braces: 我 不 是 学生 → {我|wǒ} {不|bú} {是|shì} {学生|xuésheng}.
 * A word that has it already keeps it. 不 and 一 change their tone with the word after them, 里 and 上 lose it after a noun, 个 after a number.
 */
export function markPinyin(text: string, words: Record<string, string>): string {
  const found = [...text.matchAll(WORD)].map((m) => ({ at: m.index, end: m.index + m[0].length, word: m[1] ?? m[0], pinyin: m[2] ?? words[m[0]], given: !!m[2] }));
  const near = (a: number, b: number) => found[a] && found[b] && !text.slice(found[a].end, found[b].at).trim();
  let out = "";
  let at = 0;
  found.forEach((w, i) => {
    const next = near(i, i + 1) ? found[i + 1] : undefined;
    const before = near(i - 1, i) ? found[i - 1] : undefined;
    let { pinyin } = w;
    if (!w.given && (w.word === "不" || w.word === "一")) {
      const first = next?.pinyin && (splitPinyin(next.pinyin, [...next.word].length)?.[0] ?? next.pinyin);
      const falls = next?.word === "个" || (!!first && toneOf(first) === 4);
      if (before && next && before.word === next.word) pinyin = w.word === "不" ? "bu" : "yi";
      else if (w.word === "不") pinyin = falls ? "bú" : "bù";
      else pinyin = !next || COUNTED.test(next.word) || before?.word === "第" ? "yī" : falls ? "yí" : "yì";
    }
    if (!w.given && before && w.word === "个") pinyin = "ge";
    // "In" and "on" after a noun are light: 房间里 fángjiān li.
    if (!w.given && before && (w.word === "里" || (w.word === "上" && SURFACE.test(before.word) && !/^(?:课|个|次|车|去)/.test(next?.word ?? "")))) pinyin = pinyin?.replace("ǐ", "i").replace("à", "a");
    out += text.slice(at, w.at) + (pinyin ? `{${w.word}|${pinyin}}` : w.word);
    at = w.end;
  });
  return out + text.slice(at);
}

/** The same for the tiles of one sentence: what comes after 不 can be on the next tile. */
export const markTiles = (tiles: string[], words: Record<string, string>): string[] => markPinyin(tiles.join("\n"), words).split("\n");
