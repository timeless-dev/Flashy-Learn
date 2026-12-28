// How a German word sounds, worked out from its spelling: Straße → SHTRAH-suh. The loud syllable is in capitals.
// Lessons about letters use it for whole words that are loud at the start. ö and ü have no English spelling, so they stay.
// Long vowels: ah ay ee oh oo eh öh üh. Short ones: a e i o u ö ü. A weak e is "uh", ei is "igh" as in high, ch is "kh".

/** Letters, the longer ones first, and how an English speaker would read them. */
const LETTERS: [RegExp, string[]][] = [
  [/^tsch/, ["tch"]],
  [/^sch/, ["sh"]],
  [/^chs/, ["k", "s"]],
  [/^ch/, ["kh"]],
  [/^ck/, ["k"]],
  [/^tz/, ["ts"]],
  [/^dt/, ["t"]],
  [/^ph/, ["f"]],
  [/^pf/, ["p", "f"]],
  [/^qu/, ["k", "v"]],
  [/^ng/, ["ng"]],
  [/^([bdfgklmnprt])\1/, ["$1"]],
  [/^(?:ss|ß)/, ["s"]],
  [/^s(?=[aeiouäöüy])/, ["z"]],
  [/^z/, ["ts"]],
  [/^w/, ["v"]],
  [/^v/, ["f"]],
  [/^j/, ["y"]],
  [/^x/, ["k", "s"]],
  [/^c/, ["k"]],
  // Hard at the end of a word, and before another hard sound: Tag → tahk.
  [/^b(?=$|[st])/, ["p"]],
  [/^d(?=$|s|ch)/, ["t"]],
  [/^g(?=$|[stz])/, ["k"]],
  [/^([bdfghklmnprst])/, ["$1"]],
];
const TWO: Record<string, string> = { ei: "igh", ai: "igh", au: "ow", eu: "oy", äu: "oy", ie: "ee", aa: "ah", ee: "ay", oo: "oh" };
const LONG: Record<string, string> = { a: "ah", e: "ay", i: "ee", o: "oh", u: "oo", ä: "eh", ö: "öh", ü: "üh", y: "üh" };
const SHORT: Record<string, string> = { a: "a", e: "e", i: "i", o: "o", u: "u", ä: "e", ö: "ö", ü: "ü", y: "ü" };
/** The spelling doesn't show it for these. */
const LONG_WORDS = /^(?:buch|tuch|kuchen|suchen|hoch|mond|obst|pferd|mädchen|sprache|bücher|erde|erst)$/;
const SHORT_WORDS = /^(?:an|am|ab|das|was|es|in|im|mit|man|ob|um|von|hat|bis|weg|bus)$/;
/** Two sounds that start a syllable together: Schwes-ter, but Fens-ter is Fen-ster. */
const TOGETHER = /^(?:[pbtdkgf]r|[pbkgf]l|st|sht|shp)$/;

/** Name → NAH-muh, Mitte → MIT-uh, Miete → MEE-tuh, Tag → tahk. */
export function germanSound(word: string): string {
  const all = word.toLowerCase();
  const syllables: { start: string[]; vowel: string; short: boolean; end: string[] }[] = [];
  let open: string[] = [];
  let rest = all;
  while (rest) {
    const two = /^(?:ei|ai|au|eu|äu|ie|aa|ee|oo)/.exec(rest)?.[0];
    if (two || /^[aeiouäöüy]/.test(rest)) {
      const letter = two ?? rest[0];
      const after = rest.slice(letter.length);
      const first = !syllables.length;
      let vowel: string;
      let short = false;
      if (two) vowel = TWO[two];
      else if (!first && letter === "e") {
        short = true;
        vowel = /^r(?![aeiouäöü])/.test(after) ? "e" : "uh";
      } else {
        // Long before h, ß, one consonant or nothing. In the other syllables of a word, vowels are short.
        const long = /^(?:h|ß|$|[bdfgklmnprstvwz](?:$|[aeiouäöü]))/.test(after);
        short = !first ? !/^h/.test(after) : LONG_WORDS.test(all) ? false : SHORT_WORDS.test(all) || !long;
        vowel = (short ? SHORT : LONG)[letter];
      }
      const now = syllables.at(-1);
      if (now) {
        // One sound between two vowels closes a short syllable (MIT-uh) and opens the next one after a long one (MEE-tuh).
        const cut = open.length === 1 ? (now.short ? 1 : 0) : Math.max(0, open.length - (TOGETHER.test(open.slice(-2).join("")) ? 2 : 1));
        now.end.push(...open.slice(0, cut));
        open = open.slice(cut);
      }
      syllables.push({ start: open, vowel, short, end: [] });
      open = [];
      // An h after a vowel only makes it long: Uhr, gehen.
      rest = after.replace(/^h/, "");
      continue;
    }
    const [letters, says] = (rest === all && /^s[pt]/.test(rest) ? [/^s/, ["sh"]] : LETTERS.find(([l]) => l.test(rest))) ?? [/^./, []];
    const found = (letters as RegExp).exec(rest)!;
    open.push(...(says as string[]).map((s) => s.replace("$1", found[1] ?? "")));
    rest = rest.slice(found[0].length);
  }
  syllables.at(-1)?.end.push(...open);
  return syllables
    .map((s, i) => {
      const text = s.start.join("") + s.vowel + s.end.join("");
      return i === 0 && syllables.length > 1 ? text.toUpperCase() : text;
    })
    .join("-");
}

/** Words nobody can tell apart by ear are the same here: Rad and Rat, and for many people Bären and Beeren. */
export const heardGerman = (word: string) => germanSound(word).toLowerCase().replace(/eh/g, "ay");
