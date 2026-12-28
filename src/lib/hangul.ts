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

/** Loose letters put together into blocks: ㅁㅜㄴ → 문. Every block has to start with a consonant, ㅇ included. */
export function joinLetters(letters: string[]): string {
  let out = "";
  for (let i = 0; i < letters.length; ) {
    const block = MEDIALS.includes(letters[i + 1]) ? compose(letters[i], letters[i + 1]) : null;
    if (!block) {
      out += letters[i++];
      continue;
    }
    const last = letters[i + 2];
    // A consonant with a vowel behind it starts the next block.
    const closed = last && !MEDIALS.includes(letters[i + 3]) ? compose(letters[i], letters[i + 1], last) : null;
    out += closed ?? block;
    i += closed ? 3 : 2;
  }
  return out;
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

// ── Romanization of whole words, with the sound changes between syllables ───

/** A final that is two letters: what stays, and what moves on to a following vowel. */
const SPLIT: Record<string, [string, string]> = {
  ㄳ: ["ㄱ", "ㅅ"], ㄵ: ["ㄴ", "ㅈ"], ㄶ: ["ㄴ", "ㅎ"], ㄺ: ["ㄹ", "ㄱ"], ㄻ: ["ㄹ", "ㅁ"], ㄼ: ["ㄹ", "ㅂ"],
  ㄽ: ["ㄹ", "ㅅ"], ㄾ: ["ㄹ", "ㅌ"], ㄿ: ["ㄹ", "ㅍ"], ㅀ: ["ㄹ", "ㅎ"], ㅄ: ["ㅂ", "ㅅ"],
};
const ASPIRATED: Record<string, string> = { ㄱ: "ㅋ", ㄷ: "ㅌ", ㅂ: "ㅍ", ㅈ: "ㅊ" };
const NASAL: Record<string, string> = { k: "ng", t: "n", p: "m" };

function romanizeWord(word: string): string {
  const s = Array.from(word).map((ch) => decompose(ch) ?? ch);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const cur = s[i];
    if (typeof cur === "string") {
      out += cur;
      continue;
    }
    const next = s[i + 1];
    const tail = (() => {
      const f = cur.final;
      if (!f) return "";
      if (!next || typeof next === "string") return RR_FINAL[f];
      const [stay, move] = SPLIT[f] ?? ["", f];
      const start = next.initial;
      if (start === "ㅇ") {
        if (f === "ㅇ") return "ng";
        next.initial = "";
        if (move === "ㅎ") return stay ? RR_LINK[stay] : "";
        // 같이 is said gachi, 굳이 guji.
        const said = (next.medial === "ㅣ" || next.medial === "ㅕ") && (move === "ㄷ" || move === "ㅌ") ? (move === "ㄷ" ? "j" : "ch") : RR_INITIAL[move];
        return (stay ? RR_FINAL[stay] : "") + said;
      }
      if (move === "ㅎ") {
        const rest = stay ? RR_FINAL[stay] : "";
        if (ASPIRATED[start]) next.initial = ASPIRATED[start];
        else if (start === "ㄴ") {
          if (stay === "ㄹ") next.initial = "ㄹ!";
          else if (!stay) return "n";
        }
        return rest;
      }
      // 닫히다 is said dachida, 읽고 ilgo.
      if (move === "ㄷ" && start === "ㅎ" && (next.medial === "ㅣ" || next.medial === "ㅕ")) {
        next.initial = "ㅊ";
        return "";
      }
      if (f === "ㄺ" && start === "ㄱ") return "l";
      const sound = RR_FINAL[f];
      if (start === "ㅎ" && ASPIRATED[move === "ㅅ" ? "ㄷ" : move]) {
        next.initial = "";
        return (stay ? RR_FINAL[stay] : "") + RR_INITIAL[ASPIRATED[move === "ㅅ" ? "ㄷ" : move]];
      }
      if (NASAL[sound] && (start === "ㄴ" || start === "ㅁ" || start === "ㄹ")) {
        if (start === "ㄹ") next.initial = "ㄴ";
        return NASAL[sound];
      }
      if (start === "ㄹ" && (sound === "n" || sound === "l")) {
        next.initial = "ㄹ!";
        return "l";
      }
      if (start === "ㄴ" && sound === "l") {
        next.initial = "ㄹ!";
        return "l";
      }
      if (start === "ㄹ" && (sound === "m" || sound === "ng")) next.initial = "ㄴ";
      return sound;
    })();
    const head = cur.initial === "" ? "" : cur.initial === "ㄹ!" ? "l" : RR_INITIAL[cur.initial];
    out += head + RR_MEDIAL[cur.medial] + tail;
  }
  return out;
}
const RR_LINK: Record<string, string> = { ㄴ: "n", ㄹ: "r" };

/** Korean text the way it is said, in Latin letters: 감사합니다 → gamsahamnida. Everything that isn't Hangul stays. */
export function romanizeKorean(text: string): string {
  return (
    text
      .replace(/[\uac00-\ud7a3]+/g, romanizeWord)
      // The loose letters of an ending: -(으)ㄹ게요.
      .replace(/[ㄱ-ㅎ]/g, (c) => RR_FINAL[c] || RR_INITIAL[c])
      .replace(/[ㅏ-ㅣ]/g, (c) => RR_MEDIAL[c])
  );
}
