import "server-only";
import ja from "../../../content/ja/readings.json";
import ko from "../../../content/ko/readings.json";
import zhWords from "../../../content/zh/pinyin.json";
import zh from "../../../content/zh/readings.json";
import { markPinyin, markTiles } from "../chinese";
import { romanizeKorean } from "../hangul";
import type { Lesson, LessonQuestion, SentenceBuild } from "../lessons/types";
import { kanaToRomaji } from "../japanese";
import { addReadings, showReadings } from "../readings";
import { isKanaText, isPinyinText, pinyinOf, romajiOf } from "../ruby";
import type { Card, Question } from "../types";

// Adds the pronunciation to Korean, Japanese and Chinese words in our English texts, when they are read. The texts
// themselves stay as they were written, so the admin panel shows and saves them without it.
// The readings come from `npm run readings`; Korean ones are worked out here, apart from the words that break the rules.
const MAPS: Record<string, Record<string, string>> = { ko, ja, zh };

const lookup = (lang: string) => (run: string): string | undefined =>
  lang === "ko" ? romanizeKorean(run.replace(/[\uac00-\ud7a3]+/g, (w) => MAPS.ko[w] ?? w)) : (MAPS[lang][run] ?? (lang === "ja" && /^[\u3041-\u30ff\s〜？！。、]+$/.test(run) ? kanaToRomaji(run) : undefined));

/** In a text about letters は and へ are the letters ha and he, elsewhere the particles wa and e. */
const LETTERS: Record<string, string> = { は: "ha", へ: "he" };

function marked<T extends string | null | undefined>(text: T, lang: string, card?: Card, letters = false): T {
  if (!text || !MAPS[lang]) return text;
  const find = letters && lang === "ja" ? (run: string) => LETTERS[run] ?? lookup(lang)(run) : lookup(lang);
  // A card knows best how its own word is read.
  return addReadings(text, lang, (run) => (card && run === card.term && card.romanization ? card.romanization : find(run))) as T;
}

/** Always with the pronunciation, for text that has no romanization setting. */
export const withReadings = <T extends string | null | undefined>(text: T, lang: string, letters = false): T => {
  const out = marked(text, lang, undefined, letters);
  return (out ? showReadings(out, true) : out) as T;
};

/** Notes and tips keep the marks, so that <Readable> can follow the learner's romanization setting. */
export const readableCard = (c: Card): Card => ({
  ...c,
  meaning: withReadings(c.meaning, c.language_code),
  notes: marked(c.notes, c.language_code, c),
  mnemonic: marked(c.mnemonic, c.language_code, c),
});

export const readableQuestion = (q: Question): Question => ({
  ...q,
  explanation: marked(q.explanation, q.language_code),
  passage_translation: marked(q.passage_translation, q.language_code),
});

/** A question about how something is said must not give the answer away. */
export const asksSound = (q: string) => /\b(?:is|are) \S+ said\b|\baloud\b|how do you read/i.test(q);

/** How a Korean sentence is said. Lessons don't write it down: it follows from the spelling. */
const koreanSound = (text: string) => romanizeKorean(text.replace(/[\uac00-\ud7a3]+/g, (w) => MAPS.ko[w] ?? w)).replace(/\.$/, "");

/** Japanese lessons give the reading in the sentence itself, and Chinese ones get it from `markedLesson`. */
const sound = (text: string, lang: string) => (lang === "ko" ? koreanSound(text) : lang === "ja" && isKanaText(text) ? romajiOf(text) : lang === "zh" && isPinyinText(text) ? pinyinOf(text) : undefined);

function withRoman<T extends { text: string; roman?: string }>(e: T, lang: string): T {
  return e.roman ? e : { ...e, roman: sound(e.text, lang) };
}

function buildWithRoman(b: SentenceBuild, lang: string): SentenceBuild {
  if (b.roman || b.spell || !MAPS[lang]) return b;
  return { ...b, roman: b.tiles.map((t) => (sound(t, lang) ?? t).replace(/[.,!?]+$/, "")) };
}

/** A Chinese lesson with the pinyin of every word next to it. The words come from `npm run readings`. */
function markedLesson(l: Lesson): Lesson {
  const m = (text: string) => markPinyin(text, zhWords);
  const example = <T extends { text: string }>(e: T): T => ({ ...e, text: m(e.text) });
  return {
    ...l,
    grammar: { ...l.grammar, examples: l.grammar.examples.map(example), table: l.grammar.table && { head: l.grammar.table.head.map(m), rows: l.grammar.table.rows.map((r) => r.map(m)) } },
    dialogue: l.dialogue && { ...l.dialogue, lines: l.dialogue.lines.map(example) },
    build: l.build.map((b) => {
      if (b.spell) return b;
      const tiles = markTiles(b.tiles, zhWords);
      return { ...b, tiles, also: b.also?.map((order) => order.map((t) => tiles[b.tiles.indexOf(t)])) };
    }),
    sentence: l.sentence && { ...example(l.sentence), parts: markTiles(l.sentence.parts.map((p) => p.t), zhWords).map((t, i) => ({ ...l.sentence!.parts[i], t })) },
    grow: l.grow?.map(example),
    fill: l.fill?.map((f) => ({ ...example(f), options: f.options.map(m) })),
    mistakes: l.mistakes?.map((x) => ({ ...x, wrong: m(x.wrong), right: m(x.right) })),
    story: l.story && { ...l.story, lines: l.story.lines.map(example) },
  };
}

export function readableLesson(lesson: Lesson, lang: string): Lesson {
  if (!MAPS[lang]) return lesson;
  const l = lang === "zh" ? markedLesson(lesson) : lesson;
  const r = (text: string) => withReadings(text, lang, !!l.letters);
  // Who learns the letters has to read them without help.
  const question = (q: LessonQuestion): LessonQuestion => (l.letters || asksSound(q.q) ? { ...q, why: r(q.why) } : { ...q, q: r(q.q), options: q.options.map(r), why: r(q.why) });
  const example = <T extends { text: string; roman?: string; translation: string }>(e: T): T => withRoman({ ...e, translation: r(e.translation) }, lang);
  return {
    ...l,
    title: r(l.title),
    goal: r(l.goal),
    description: r(l.description),
    intro: r(l.intro),
    culture: r(l.culture),
    grammar: {
      ...l.grammar,
      title: r(l.grammar.title),
      body: l.grammar.body.map(r),
      pattern: r(l.grammar.pattern),
      examples: l.grammar.examples.map(example),
      tip: r(l.grammar.tip),
      check: question(l.grammar.check),
    },
    dialogue: l.dialogue && { scene: r(l.dialogue.scene), lines: l.dialogue.lines.map(example), check: question(l.dialogue.check) },
    build: l.build.map((b) => buildWithRoman(b, lang)),
    test: l.test.map(question),
    sentence: l.sentence && { ...example(l.sentence), parts: l.sentence.parts.map((p) => ({ ...p, note: p.note && r(p.note) })) },
    grow: l.grow?.map((g) => ({ ...example(g), note: r(g.note) })),
    fill: l.fill?.map((f) => ({ ...withRoman(f, lang), why: r(f.why) })),
    mistakes: l.mistakes?.map((m) => ({ ...m, why: r(m.why) })),
    story: l.story && { title: r(l.story.title), lines: l.story.lines.map(example), check: question(l.story.check) },
    letters: l.letters,
  };
}
