export interface LessonQuestion {
  q: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
  /** Shown after answering. */
  why: string;
}

export interface LessonExample {
  text: string;
  /** Romanization; only for languages that have one. */
  roman?: string;
  translation: string;
}

export interface LessonLine extends LessonExample {
  who: string;
}

export interface SentenceBuild {
  en: string;
  /** The sentence in order, cut into tiles. */
  tiles: string[];
  /** The romanization of each tile. */
  roman?: string[];
  /** Other orders that are also right, as tile lists. */
  also?: string[][];
  /** The tiles are letters that make one word, not words that make a sentence. */
  spell?: boolean;
  /** What to say for a word spelled in pinyin: the word in characters. */
  say?: string;
}

/** One piece of a sentence: a word, or a small part joined to it. */
export interface SentencePart {
  t: string;
  /** What it means or does here: "I", "marks the topic". */
  means: string;
  note?: string;
  /** Set on the pieces this lesson is about. */
  grammar?: boolean;
}

/** The sentence a lesson is built around, taken apart. */
export interface KeySentence extends LessonExample {
  parts: SentencePart[];
}

/** The same sentence, a little longer each time. */
export interface GrowStep extends LessonExample {
  /** What was added and why it goes there. */
  note: string;
}

/** A sentence with a gap, written as __. */
export interface FillGap {
  text: string;
  roman?: string;
  translation: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Mistake {
  en: string;
  wrong: string;
  right: string;
  why: string;
}

export interface Letter {
  char: string;
  sound: string;
  hint: string;
  /** A word to hear it in, when a voice can't read the letter itself: 妈 for mā. */
  say?: string;
}

export interface Story {
  title: string;
  lines: LessonExample[];
  check: LessonQuestion;
}

export interface Lesson {
  slug: string;
  title: string;
  /** What the learner can do afterwards: "Greet someone and thank them." */
  goal: string;
  /** For search results. */
  description: string;
  intro: string;
  /** Card keys, in teaching order. The first four are taught before the grammar. */
  words: string[];
  grammar: {
    title: string;
    body: string[];
    pattern: string;
    /** The forms side by side. */
    table?: { head: string[]; rows: string[][] };
    examples: LessonExample[];
    tip: string;
    check: LessonQuestion;
  };
  /** Only a lesson about letters has none. */
  dialogue?: { scene: string; lines: LessonLine[]; check: LessonQuestion };
  /** The first is practice, the second is part of the test, a third is more practice. */
  build: SentenceBuild[];
  test: LessonQuestion[];
  culture: string;

  // The rest makes a lesson a full one. docs/lesson-standard.md says which lesson needs what.
  sentence?: KeySentence;
  grow?: GrowStep[];
  fill?: FillGap[];
  mistakes?: Mistake[];
  /** A short text that uses what the unit taught. */
  story?: Story;
  letters?: Letter[];
  /** Blocks to tap, hear and tell apart. In a pinyin lesson {妈|mā}: the character is said, the pinyin is shown. */
  sounds?: string[];
}

/** How long a lesson takes, for people who start it. */
export const lessonMinutes = (l: Lesson) => (l.letters ? "8–10" : l.sentence ? "12–15" : "5–8");

/** Five lessons that belong together, with a checkpoint at the end. */
export interface Unit {
  slug: string;
  title: string;
  goal: string;
  /** The part of the course it belongs to. */
  stage: string;
  /** The checkpoint of the earlier short course whose pass counts for this unit's. */
  oldCheckpoint?: number;
  lessons: Lesson[];
}
