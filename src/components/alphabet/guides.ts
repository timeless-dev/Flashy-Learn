// How each writing system is taught: the groups its letters come in and the words around them.

export interface LetterGroup {
  /** The "kind" of these letters in content/<lang>/characters.json. */
  kind: string;
  label: string;
  blurb: string;
  /** Kana tables keep their five vowel columns; everything else flows. */
  layout?: "kana";
}

export interface ScriptGuideText {
  /** The writing system in its own letters, above the title. */
  native: string;
  title: string;
  intro: string;
  steps: { title: string; body: string; demo: string }[];
  /** The guide's tile on the dashboard. */
  tile: { sign: string; text: string };
  heading: string;
  groups: LetterGroup[];
  /** sameGroup: wrong answers come from the letter's own group, so that a meaning isn't mixed with sounds. */
  quiz: { intro: string; button: string; perfect: string; sameGroup?: boolean };
}

export const SCRIPT_GUIDES: Record<string, ScriptGuideText> = {
  ko: {
    native: "한글",
    title: "Read Korean in an afternoon",
    intro:
      "Hangul is one of the most logical writing systems in the world. Learn it first — every word after becomes easier to remember because you can see how it sounds.",
    steps: [
      { title: "24 letters", body: "14 consonants and 10 vowels — designed in 1443 to be learned in days, not years.", demo: "ㄱ ㄴ ㅏ ㅗ" },
      { title: "Stacked in blocks", body: "Each syllable is a block: consonant + vowel, plus an optional final consonant underneath.", demo: "ㅎ+ㅏ+ㄴ = 한" },
      { title: "Silent ㅇ", body: "A syllable can't start with a vowel, so a silent ㅇ fills the spot. At the end ㅇ sounds like “ng”.", demo: "아 · 강" },
    ],
    tile: { sign: "한", text: "Every letter with its sound, a memory hook and a syllable builder." },
    heading: "The letters",
    groups: [
      { kind: "consonant", label: "Consonants", blurb: "14 basic consonants. Their shapes mimic the mouth, tongue or throat making the sound." },
      { kind: "double_consonant", label: "Double", blurb: "5 tense consonants — said with a tight throat and no puff of air." },
      { kind: "vowel", label: "Vowels", blurb: "10 basic vowels built from a dot (sky), a flat line (earth) and a vertical line (person)." },
      { kind: "compound_vowel", label: "Combined", blurb: "11 vowels made by joining basic ones — ㅗ + ㅏ = ㅘ (wa)." },
    ],
    quiz: { intro: "10 quick letters. Say the sound out loud before you choose.", button: "Start letter quiz", perfect: "You can read Hangul!" },
  },
  ja: {
    native: "かな",
    title: "Read kana in a week",
    intro:
      "Japanese mixes three scripts. Start with the two kana: every kana stands for one sound, and only a few small words like は (wa) break the rule. With them you can read every word on Wordopus, because kanji come with their kana reading.",
    steps: [
      { title: "Hiragana", body: "Round letters for Japanese words and word endings. Learn these 46 first.", demo: "さくら" },
      { title: "Katakana", body: "The same 46 sounds with straight strokes, for words from other languages.", demo: "コーヒー" },
      { title: "Two small marks", body: "Two dots make a sound heavier and a circle makes it pop: ha, ba, pa.", demo: "は ば ぱ" },
    ],
    tile: { sign: "あ", text: "Hiragana and katakana, each with its sound and a memory hook." },
    heading: "The kana",
    groups: [
      { kind: "hiragana", label: "Hiragana", blurb: "46 basic letters. Read each row left to right: a, i, u, e, o.", layout: "kana" },
      { kind: "hiragana_mark", label: "With marks", blurb: "Two dots or a small circle change the sound: か ka becomes が ga, は ha becomes ぱ pa.", layout: "kana" },
      { kind: "hiragana_pair", label: "Pairs", blurb: "A small や, ゆ or よ melts into the letter before it: き + ゃ = きゃ, one beat." },
      { kind: "katakana", label: "Katakana", blurb: "The same 46 sounds in straight strokes, for borrowed words, names and sound effects.", layout: "kana" },
      { kind: "katakana_mark", label: "With marks", blurb: "The marks work exactly as in hiragana: カ ka becomes ガ ga.", layout: "kana" },
      { kind: "katakana_pair", label: "Pairs", blurb: "Small letters again, including the ones made for foreign sounds, like ファ fa and ティ ti." },
    ],
    quiz: { intro: "10 quick kana. Say the sound out loud before you choose.", button: "Start kana quiz", perfect: "You can read kana!" },
  },
  zh: {
    native: "拼音",
    title: "Hear the tones first",
    intro:
      "Chinese characters show meaning, not sound, so learners read the sound in pinyin: Latin letters with a tone mark. Get the four tones into your ear, then meet the characters most words are built from.",
    steps: [
      { title: "Four tones", body: "The same syllable means four different things: high, rising, low or falling.", demo: "mā má mǎ mà" },
      { title: "Start and ending", body: "A syllable is a first consonant plus an ending. Learn 21 starts and 35 endings and you can say everything.", demo: "h + ǎo = hǎo" },
      { title: "Built from parts", body: "Characters reuse the same pieces. 女 woman and 子 child together make 好, good.", demo: "女 + 子 = 好" },
    ],
    tile: { sign: "好", text: "The four tones, every pinyin sound and your first characters." },
    heading: "Sounds and characters",
    groups: [
      { kind: "tone", label: "Tones", blurb: "Four tones and a light one. Copy the melody with your hand while you listen." },
      { kind: "initial", label: "Starts", blurb: "21 consonants a syllable can begin with. You hear each one in a real syllable." },
      { kind: "final", label: "Endings", blurb: "Vowels and vowel groups that finish a syllable, with an n or ng at most." },
      { kind: "radical", label: "Building blocks", blurb: "Pieces you will meet inside hundreds of characters. They often hint at the meaning. The button reads the name of the piece." },
      { kind: "character", label: "First characters", blurb: "Simple characters that are words themselves and return in many longer ones." },
    ],
    quiz: { intro: "10 quick ones. Say the answer out loud before you choose.", button: "Start sound quiz", perfect: "Your pinyin is solid!", sameGroup: true },
  },
  es: {
    native: "El alfabeto",
    title: "Say anything you can read",
    intro:
      "Spanish is written almost exactly as it sounds. Learn the few letters that differ from English once, and you can read any word aloud, even one you have never seen.",
    steps: [
      { title: "Five clean vowels", body: "a, e, i, o, u always keep the same short sound, wherever they stand.", demo: "a e i o u" },
      { title: "One extra letter", body: "ñ is its own letter, said like the ny in canyon.", demo: "mañana" },
      { title: "The accent helps", body: "An accent mark shows which syllable to press on. It never changes the vowel.", demo: "café" },
    ],
    tile: { sign: "ñ", text: "Every letter with its sound, and the pairs and accents to know." },
    heading: "The letters",
    groups: [
      { kind: "vowel", label: "Vowels", blurb: "Five vowels, five sounds. Keep them short and clear." },
      { kind: "consonant", label: "Consonants", blurb: "Most sound as in English. Listen closely to h, j, r, v and z." },
      { kind: "pair", label: "Pairs", blurb: "Letters that work together: ch, ll, rr, and the silent u in que and gui." },
      { kind: "accent", label: "Marks", blurb: "Accented vowels, the two dots of ü, and the marks that open a question or an exclamation." },
    ],
    quiz: { intro: "10 quick letters. Say the sound out loud before you choose.", button: "Start letter quiz", perfect: "You can read Spanish aloud!", sameGroup: true },
  },
  de: {
    native: "Das Alphabet",
    title: "Read German out loud",
    intro:
      "German spelling follows firm rules. Once you know the umlauts, the ß and a handful of letter pairs, you can read even the longest word on a street sign.",
    steps: [
      { title: "Three umlauts", body: "ä, ö and ü are vowels of their own. Round your lips for the last two.", demo: "ä ö ü" },
      { title: "A sharp s", body: "ß is a clear s after a long vowel. It never starts a word.", demo: "Straße" },
      { title: "Pairs with one sound", body: "ei sounds like eye, ie like ee. Mix them up and wine turns into Vienna.", demo: "Wein · Wien" },
    ],
    tile: { sign: "ß", text: "Every letter with its sound, the umlauts and the pairs to know." },
    heading: "The letters",
    groups: [
      { kind: "letter", label: "A to Z", blurb: "The 26 letters you know. Listen closely to j, v, w and z." },
      { kind: "umlaut", label: "Special", blurb: "Three umlauts and the ß, which only German uses." },
      { kind: "pair", label: "Pairs", blurb: "Letters that make one sound together, like sch, ei and eu." },
      { kind: "ending", label: "Endings", blurb: "At the end of a word some letters change: b, d and g turn hard, and -er sounds almost like a." },
    ],
    quiz: { intro: "10 quick letters. Say the sound out loud before you choose.", button: "Start letter quiz", perfect: "You can read German aloud!", sameGroup: true },
  },
};
