// What a word has to get right before learners see it. Used by the content
// scripts and by the word form in the admin panel, so both follow the same rules.
import { isHan, splitPinyin } from "./chinese.ts";
import { parseExample } from "./example.ts";
import { furigana } from "./japanese.ts";

export interface CardText {
  term?: string | null;
  romanization?: string | null;
  pronunciation?: string | null;
  meaning?: string | null;
  example?: string | null;
  example_romanization?: string | null;
  example_translation?: string | null;
  mnemonic?: string | null;
  notes?: string | null;
}

export interface CardIssue {
  field: keyof CardText;
  problem: string;
}

const KANA = /^[\u3041-\u309f\u30a0-\u30ff\s〜・、。（）]+$/;
const PLAIN: (keyof CardText)[] = ["term", "romanization", "pronunciation", "meaning", "example_romanization", "example_translation", "notes", "mnemonic"];
const hanCount = (s: string) => [...s].filter(isHan).length;

/** Everything wrong with one word, and the field to fix. */
export function cardIssues(c: CardText, lang: string): CardIssue[] {
  const out: CardIssue[] = [];
  const add = (field: keyof CardText, problem: string) => out.push({ field, problem });
  const raw = c.example ?? "";
  const term = c.term ?? "";
  const { example, example_marks } = parseExample(raw);
  if (!/^(?:[^{}]*\{[^{}]+\})*[^{}]*$/.test(raw)) add("example", "braces in the example don't pair up");
  for (const f of PLAIN) if (/[{}]/.test(c[f] ?? "")) add(f, `braces belong in the example only, not in "${f}"`);
  // Korean finds the word in its example by itself; the other languages mark it.
  if (lang !== "ko" && example && !example_marks?.length) add("example", "mark the word in the example with {braces}");
  if (lang === "ja") {
    if (c.pronunciation && !KANA.test(c.pronunciation)) add("pronunciation", `"pronunciation" has to be kana: ${c.pronunciation}`);
    if (c.pronunciation && !furigana(term, c.pronunciation)) add("pronunciation", `reading ${c.pronunciation} doesn't fit ${term}`);
    if (example && !(c.example_romanization && furigana(example, c.example_romanization))) add("example_romanization", "the example's kana reading doesn't fit it");
  }
  if (lang === "zh") {
    if (!splitPinyin(c.romanization ?? "", hanCount(term))) add("romanization", `pinyin ${c.romanization ?? ""} doesn't fit ${term}`);
    if (example && !splitPinyin(c.example_romanization ?? "", hanCount(example))) add("example_romanization", "the example's pinyin doesn't fit it");
  }
  return out;
}

export const cardProblems = (c: CardText, lang: string): string[] => cardIssues(c, lang).map((i) => i.problem);
