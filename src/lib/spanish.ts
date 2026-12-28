// How a Spanish word sounds, worked out from its spelling: queso → KEH-soh. The loud syllable is in capitals.
// Lessons about letters use it. c before e and i, and z, are written "th", as in most of Spain.

/** Letters, the longer ones first, and how an English speaker would read them. Vowels are missing here. */
const LETTERS: [RegExp, string][] = [
  [/^ch/, "ch"],
  [/^ll/, "y"],
  [/^rr/, "rr"],
  [/^qu/, "k"],
  [/^gu(?=[eiéí])/, "gh"],
  [/^gü/, "gw"],
  [/^[cz](?=[eiéí])/, "th"],
  [/^g(?=[eiéí])/, "h"],
  [/^y(?=[aeiouáéíóú])/, "y"],
  [/^h/, ""],
  [/^z/, "th"],
  [/^c/, "k"],
  [/^j/, "h"],
  [/^ñ/, "ny"],
  [/^v/, "b"],
  [/^x/, "ks"],
  [/^[bdfgklmnprstw]/, "$&"],
];
const VOWEL = /^[aeiouyáéíóúü]/;
const VOWELS: Record<string, string> = { a: "ah", e: "eh", i: "ee", o: "oh", u: "oo" };
/** Consonants that start a syllable together: li-bro, not lib-ro. */
const TOGETHER = /^(?:[pbfkg][lr]|[td]r)$/;

/** á → a */
const plain = (v: string) => (v === "y" ? "i" : v.normalize("NFD")[0]);
const isWeak = (v: string) => /^[iuyü]$/.test(v);
/** Said in one go, as in siete, cuídate and veintiún. Two strong vowels stay apart, and so does í or ú next to one: día. */
const isGlide = (a: string, b: string) => (isWeak(a) || isWeak(b)) && !(/[íú]/.test(a + b) && /[aeo]/.test(a + b));

type Sound = { vowel: string } | { say: string };

function soundsOf(word: string): Sound[] {
  const out: Sound[] = [];
  let rest = word.toLowerCase();
  let before = "";
  while (rest) {
    const [letter, say] = LETTERS.map(([l, s]) => [l.exec(rest)?.[0], s] as const).find(([l]) => l) ?? [];
    if (letter) {
      // r is rolled at the start of a word, and after l, n and s.
      const rolled = letter === "r" && /^[lns]?$/.test(before);
      // x is two sounds, k and s, and they can belong to two syllables.
      for (const one of say === "ks" ? ["k", "s"] : say ? [say] : []) out.push({ say: rolled ? "rr" : one === "$&" ? letter : one });
    } else if (VOWEL.test(rest)) out.push({ vowel: rest[0] });
    before = (letter ?? rest[0]).at(-1)!;
    rest = rest.slice((letter ?? rest[0]).length);
  }
  return out;
}

/** Vowels said in one go: ie → yeh, ua → wah, ai → ahy. */
function vowelSound(vowels: string[]): string {
  const strong = vowels.findIndex((v) => !isWeak(v));
  const main = strong < 0 ? vowels.length - 1 : strong;
  return vowels.map((v, i) => (i === main ? VOWELS[plain(v)] : plain(v) === "u" ? "w" : "y")).join("");
}

/** pan → pahn, libro → LEE-broh, canción → kahn-THYOHN. */
export function spanishSound(word: string): string {
  const syllables: { start: string[]; vowels: string[]; end: string[] }[] = [];
  let open: string[] = [];
  let last: Sound | undefined;
  for (const s of soundsOf(word)) {
    if ("say" in s) open.push(s.say);
    else {
      const now = syllables.at(-1);
      if (now && last && "vowel" in last && isGlide(last.vowel, s.vowel)) now.vowels.push(s.vowel);
      else {
        // Of the consonants between two vowels, the last one or a pair such as br starts the new syllable.
        const cut = now ? Math.max(0, open.length - (TOGETHER.test(open.slice(-2).join("")) ? 2 : 1)) : 0;
        now?.end.push(...open.slice(0, cut));
        syllables.push({ start: open.slice(cut), vowels: [s.vowel], end: [] });
      }
      open = [];
    }
    last = s;
  }
  syllables.at(-1)?.end.push(...open);
  const marked = syllables.findIndex((s) => s.vowels.some((v) => /[áéíóú]/.test(v)));
  const loud = marked >= 0 ? marked : syllables.length - (/[aeiouns]$/i.test(word) ? 2 : 1);
  return syllables
    .map((s, i) => {
      const text = s.start.join("") + vowelSound(s.vowels) + s.end.join("");
      return i === loud && syllables.length > 1 ? text.toUpperCase() : text;
    })
    .join("-");
}

/** Words nobody can tell apart by ear, at least in Latin America, are the same here: casa and caza. */
export const heardSpanish = (word: string) => spanishSound(word).replace(/th/gi, (th) => (th === "TH" ? "S" : "s"));
