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
    examples: LessonExample[];
    tip: string;
    check: LessonQuestion;
  };
  dialogue: { scene: string; lines: LessonLine[]; check: LessonQuestion };
  /** The first is practice, the second is part of the test. */
  build: SentenceBuild[];
  test: LessonQuestion[];
  culture: string;
}
