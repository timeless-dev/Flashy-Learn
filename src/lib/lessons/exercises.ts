// The questions of a lesson, made from its words and its written questions.

import type { Card } from "../types";
import { hasHangul, joinLetters, romanizeKorean } from "../hangul.ts";
import { kanaSound } from "../japanese.ts";
import { isKanaText, isPinyinText, pinyinOf, plainText, romajiOf } from "../ruby.ts";
import { germanSound, heardGerman } from "../german.ts";
import { heardSpanish, spanishSound } from "../spanish.ts";
import { sameAnswer, sample, shuffle } from "../utils.ts";
import type { FillGap, Lesson, LessonQuestion, Letter, Mistake, SentenceBuild } from "./types";

export type WordQuestion = "meaning" | "reverse" | "listening";

export interface ChoiceOption {
  text: string;
  roman?: string | null;
  /** Shown once answered: what the option means, or how it's written. */
  after?: string;
}

export interface ChoiceExercise {
  kind: "choice";
  id: string;
  type: WordQuestion | "written" | "fill" | "sound" | "mistake";
  /** The word it asks about. */
  card?: Card;
  q?: string;
  /** The sentence with a gap, or the block to listen to. */
  text?: string;
  roman?: string;
  options: ChoiceOption[];
  answer: number;
  why?: string;
}

export interface BuildExercise {
  kind: "build";
  id: string;
  build: SentenceBuild;
  /** The tiles as shown, by their place in the sentence. */
  order: number[];
}

export type Exercise = ChoiceExercise | BuildExercise;

const sound = (c: Card) => (c.pronunciation ?? c.term).replace(/[\s[\]]/g, "");

/** A multiple-choice question about a word, or null when there aren't enough other words to choose from. */
export function wordExercise(card: Card, pool: Card[], type: WordQuestion, id = `${type}-${card.id}`): ChoiceExercise | null {
  const wrong: Card[] = [];
  for (const c of shuffle(pool)) {
    if (wrong.length === 3) break;
    if (c.id === card.id || sameAnswer(c, card) || (type === "listening" && sound(c) === sound(card))) continue;
    wrong.push(c);
  }
  if (wrong.length < 2) return null;
  const options = shuffle([card, ...wrong]);
  return {
    kind: "choice",
    id,
    type,
    card,
    options: options.map((c) => (type === "reverse" ? { text: c.term, roman: c.romanization, after: c.meaning } : { text: c.meaning, after: c.term })),
    answer: options.indexOf(card),
  };
}

export function writtenExercise(q: LessonQuestion, id: string): ChoiceExercise {
  const order = shuffle(q.options.map((_, i) => i));
  return { kind: "choice", id, type: "written", q: q.q, options: order.map((i) => ({ text: q.options[i] })), answer: order.indexOf(q.answer), why: q.why };
}

const termOption = (text: string): ChoiceOption => (hasHangul(text) ? { text, roman: romanizeKorean(text) } : isKanaText(text) ? { text, roman: romajiOf(text) } : isPinyinText(text) ? { text, roman: pinyinOf(text) } : { text });

/** A gap to fill. */
export function fillExercise(f: FillGap, id: string): ChoiceExercise {
  const order = shuffle(f.options.map((_, i) => i));
  return { kind: "choice", id, type: "fill", q: f.translation, text: f.text, roman: f.roman, options: order.map((i) => termOption(f.options[i])), answer: order.indexOf(f.answer), why: f.why };
}

/** The right sentence next to the one learners often say. */
export function mistakeExercise(m: Mistake, id: string): ChoiceExercise {
  const options = shuffle([m.right, m.wrong]);
  return { kind: "choice", id, type: "mistake", q: m.en, options: options.map(termOption), answer: options.indexOf(m.right), why: m.why };
}

const isLatin = (block: string) => /^\p{Script=Latin}+$/u.test(block);

/** How a Hangul block, a piece of kana or a whole Spanish or German word sounds. */
const soundOf = (block: string, lang?: string) => (hasHangul(block) ? romanizeKorean(block) : isPinyinText(block) ? pinyinOf(block) : isLatin(block) ? (lang === "de" ? germanSound : spanishSound)(block) : kanaSound(block));

/** Blocks that sound the same today (애 and 에, 왜 and 웨) can't be told apart by ear. Neither can お and を. */
const heard = (block: string, lang?: string) => (isLatin(block) ? (lang === "de" ? heardGerman : heardSpanish)(block) : soundOf(block).replace(/wae|oe/g, "we").replace(/ae/g, "e"));

/** What the learner sees on a sound: pinyin for a Chinese one, the block itself for all others. */
export const shownSound = (block: string) => (isPinyinText(block) ? pinyinOf(block) : block);

/** "Which one did you hear?" A Chinese character says what it is in the list of letters. */
export function soundRound(sounds: string[], count = 3, letters: Letter[] = [], lang?: string): ChoiceExercise[] {
  const after = (block: string) => (isPinyinText(block) ? `${plainText(block)} ${pinyinOf(block)}` : (letters.find((l) => l.say && l.char === block)?.sound ?? soundOf(block, lang)));
  return sample(sounds, count).map((text, n) => {
    const wrong: string[] = [];
    for (const s of shuffle(sounds)) if (wrong.length < 3 && ![text, ...wrong].some((x) => heard(x, lang) === heard(s, lang))) wrong.push(s);
    const options = shuffle([text, ...wrong]);
    return { kind: "choice", id: `sound-${n}`, type: "sound", text, options: options.map((o) => ({ text: shownSound(o), after: after(o) })), answer: options.indexOf(text), why: isPinyinText(text) ? `You heard ${pinyinOf(text)}, as in ${plainText(text)}.` : `${text} is said “${after(text)}”.` };
  });
}

/** The finished sentence or word. */
export const builtText = (build: SentenceBuild, tiles: string[], lang: string): string =>
  build.spell ? (lang === "ko" ? joinLetters(tiles) : tiles.join("")) : tiles.join(lang === "ja" || lang === "zh" ? "" : " ");

export function buildExercise(build: SentenceBuild, id: string): BuildExercise {
  const inOrder = build.tiles.map((_, i) => i);
  // Never hand out the finished sentence.
  let order = shuffle(inOrder);
  for (let i = 0; i < 20 && isRightOrder(build, order); i++) order = shuffle(inOrder);
  return { kind: "build", id, build, order };
}

/** True when these tiles, by their place in the sentence, make a right sentence. */
export function isRightOrder(build: SentenceBuild, picked: number[]): boolean {
  const made = picked.map((i) => build.tiles[i]).join("|");
  return [build.tiles, ...(build.also ?? [])].some((s) => s.join("|") === made);
}

const ROUND: WordQuestion[] = ["meaning", "listening", "reverse"];

function wordRound(cards: Card[], pool: Card[], count: number, id: string): ChoiceExercise[] {
  const out: ChoiceExercise[] = [];
  for (const card of sample(cards, cards.length)) {
    if (out.length === count) break;
    const type = ROUND[out.length % ROUND.length];
    const e = wordExercise(card, pool, type, `${id}-${out.length}`);
    if (e) out.push(e);
  }
  return out;
}

/** Quick questions right after the first words. */
export const practiceRound = (cards: Card[]) => wordRound(cards, cards, 3, "practice");

/** The test at the end of a lesson: 5 words, 2 written questions, 1 sentence. */
export function lessonTest(lesson: Lesson, cards: Card[]): Exercise[] {
  return [...wordRound(cards, cards, 5, "word"), ...lesson.test.map((q, i) => writtenExercise(q, `written-${i}`)), buildExercise(lesson.build[1], "build")];
}

/** 10 questions about several lessons: 6 words, 2 written questions, 2 sentences. */
export function checkpointTest(lessons: Lesson[], cards: Card[]): Exercise[] {
  const written = sample(lessons.flatMap((l) => l.test), 2);
  const builds = sample(lessons.flatMap((l) => l.build), 2);
  return [...wordRound(cards, cards, 6, "word"), ...written.map((q, i) => writtenExercise(q, `written-${i}`)), ...builds.map((b, i) => buildExercise(b, `build-${i}`))];
}
