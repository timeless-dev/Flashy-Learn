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
