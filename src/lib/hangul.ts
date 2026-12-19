// Hangul syllable (de)composition using Unicode arithmetic.
// A syllable = 0xAC00 + (initial * 21 + medial) * 28 + final

export const INITIALS = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
export const MEDIALS = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
export const FINALS = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];

const BASE = 0xac00;
const LAST = 0xd7a3;

export interface Syllable {
  char: string;
  initial: string;
  medial: string;
  final: string;
}

export function isHangulSyllable(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= BASE && code <= LAST;
}

export function decompose(ch: string): Syllable | null {
  if (!ch || !isHangulSyllable(ch)) return null;
  const offset = ch.charCodeAt(0) - BASE;
  const final = offset % 28;
  const medial = ((offset - final) / 28) % 21;
  const initial = Math.floor(offset / 28 / 21);
  return {
    char: ch,
    initial: INITIALS[initial],
    medial: MEDIALS[medial],
    final: FINALS[final],
  };
}

export function compose(initial: string, medial: string, final = ""): string | null {
  const i = INITIALS.indexOf(initial);
  const m = MEDIALS.indexOf(medial);
  const f = FINALS.indexOf(final);
  if (i < 0 || m < 0 || f < 0) return null;
  return String.fromCharCode(BASE + (i * 21 + m) * 28 + f);
}

/** Break a word into syllables (non-Hangul characters are skipped). */
export function breakdown(text: string): Syllable[] {
  return Array.from(text)
    .map((ch) => decompose(ch))
    .filter((s): s is Syllable => s !== null);
}

export function hasHangul(text: string | null | undefined): boolean {
  return !!text && /[\uac00-\ud7a3]/.test(text);
}

// Revised Romanization values for each jamo (initial / final position).
const RR_INITIAL: Record<string, string> = {
  ㄱ: "g", ㄲ: "kk", ㄴ: "n", ㄷ: "d", ㄸ: "tt", ㄹ: "r", ㅁ: "m", ㅂ: "b", ㅃ: "pp",
  ㅅ: "s", ㅆ: "ss", ㅇ: "", ㅈ: "j", ㅉ: "jj", ㅊ: "ch", ㅋ: "k", ㅌ: "t", ㅍ: "p", ㅎ: "h",
};
const RR_MEDIAL: Record<string, string> = {
  ㅏ: "a", ㅐ: "ae", ㅑ: "ya", ㅒ: "yae", ㅓ: "eo", ㅔ: "e", ㅕ: "yeo", ㅖ: "ye", ㅗ: "o",
  ㅘ: "wa", ㅙ: "wae", ㅚ: "oe", ㅛ: "yo", ㅜ: "u", ㅝ: "wo", ㅞ: "we", ㅟ: "wi", ㅠ: "yu",
  ㅡ: "eu", ㅢ: "ui", ㅣ: "i",
};
const RR_FINAL: Record<string, string> = {
  "": "", ㄱ: "k", ㄲ: "k", ㄳ: "k", ㄴ: "n", ㄵ: "n", ㄶ: "n", ㄷ: "t", ㄹ: "l", ㄺ: "k",
  ㄻ: "m", ㄼ: "l", ㄽ: "l", ㄾ: "l", ㄿ: "p", ㅀ: "l", ㅁ: "m", ㅂ: "p", ㅄ: "p", ㅅ: "t",
  ㅆ: "t", ㅇ: "ng", ㅈ: "t", ㅊ: "t", ㅋ: "k", ㅌ: "t", ㅍ: "p", ㅎ: "t",
};

/** Letter-by-letter romanization of a single syllable (no sound-change rules). */
export function romanizeSyllable(s: Syllable): string {
  return `${RR_INITIAL[s.initial] ?? ""}${RR_MEDIAL[s.medial] ?? ""}${RR_FINAL[s.final] ?? ""}`;
}
