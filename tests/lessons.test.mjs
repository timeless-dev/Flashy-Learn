import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildExercise, checkpointTest, isRightOrder, lessonTest, practiceRound, wordExercise, writtenExercise } from "../src/lib/lessons/exercises.ts";
import { bestLesson, lessonFor } from "../src/lib/lessons/links.ts";
import { lessonResults, passMark } from "../src/lib/lessons/results.ts";
import { sameAnswer } from "../src/lib/utils.ts";
import { lessonProblems } from "../scripts/lessons-lib.mjs";

const read = (lang, file) => JSON.parse(readFileSync(new URL(`../content/${lang}/${file}.json`, import.meta.url), "utf8"));
const LANGS = ["ko", "ja", "zh", "es", "de"];
const data = Object.fromEntries(
  LANGS.map((lang) => {
    const cards = read(lang, "cards").map((c) => ({ ...c, id: c.key }));
    return [lang, { cards, byKey: new Map(cards.map((c) => [c.key, c])), lessons: read(lang, "lessons") }];
  }),
);

test("every language has ten complete lessons", () => {
  for (const lang of LANGS) assert.deepEqual(lessonProblems(lang, data[lang].lessons, data[lang].cards), [], lang);
});

test("the check finds an unknown word and a wrong answer index", () => {
  const { lessons, cards } = data.ko;
  const broken = structuredClone(lessons);
  broken[0].words[0] = "no-such-word";
  broken[1].test[0].answer = 9;
  const problems = lessonProblems("ko", broken, cards).join("\n");
  assert.match(problems, /unknown word "no-such-word"/);
  assert.match(problems, /answer is out of range/);
});

test("every lesson gives a full test with one right answer per question", () => {
  for (const lang of LANGS) {
    for (const lesson of data[lang].lessons) {
      const cards = lesson.words.map((k) => data[lang].byKey.get(k));
      for (let run = 0; run < 20; run++) {
        const t = lessonTest(lesson, cards);
        assert.equal(t.length, 8, `${lang} ${lesson.slug}`);
        assert.equal(practiceRound(cards.slice(0, 4)).length, 3, `${lang} ${lesson.slug} practice`);
        for (const e of t) {
          if (e.kind === "build") assert.equal(isRightOrder(e.build, e.order), false);
          else {
            assert.ok(e.options.length >= 3 && e.options[e.answer]);
            assert.equal(new Set(e.options.map((o) => o.text)).size, e.options.length, `${lang} ${lesson.slug} ${e.id}`);
          }
        }
      }
    }
  }
});

test("a checkpoint has ten questions", () => {
  for (const lang of LANGS) {
    for (const part of [data[lang].lessons.slice(0, 5), data[lang].lessons.slice(5)]) {
      const cards = part.flatMap((l) => l.words).map((k) => data[lang].byKey.get(k));
      assert.equal(checkpointTest(part, cards).length, 10, lang);
    }
  }
});

test("a word with the same meaning is never a wrong option", () => {
  const card = (id, term, meaning) => ({ id, term, meaning, pronunciation: null, romanization: null });
  const word = card("a", "채소", "vegetable");
  const pool = [word, card("b", "야채", "vegetable"), card("c", "물", "water"), card("d", "집", "house"), card("e", "책", "book")];
  for (let i = 0; i < 30; i++) {
    const e = wordExercise(word, pool, "reverse");
    assert.ok(!e.options.some((o) => o.text === "야채"));
    assert.equal(e.options[e.answer].text, "채소");
  }
  assert.ok(sameAnswer(word, pool[1]));
  assert.equal(wordExercise(word, pool.slice(0, 3), "meaning"), null);
});

test("shuffled written questions keep their right answer", () => {
  for (let i = 0; i < 30; i++) {
    const e = writtenExercise({ q: "?", options: ["a", "b", "c"], answer: 2, why: "" }, "x");
    assert.equal(e.options[e.answer].text, "c");
  }
});

test("another right order of the sentence counts, and equal tiles can swap", () => {
  const build = { en: "", tiles: ["Heute", "gehe", "ich", "nach Hause."], also: [["ich", "gehe", "Heute", "nach Hause."]] };
  assert.equal(isRightOrder(build, [0, 1, 2, 3]), true);
  assert.equal(isRightOrder(build, [2, 1, 0, 3]), true);
  assert.equal(isRightOrder(build, [1, 0, 2, 3]), false);
  assert.equal(isRightOrder({ en: "", tiles: ["a", "b", "a"] }, [2, 1, 0]), true);
  assert.equal(buildExercise(build, "x").order.length, 4);
});

test("6 of 8 and 8 of 10 pass", () => {
  assert.equal(passMark(8), 6);
  assert.equal(passMark(10), 8);
});

test("the best attempt counts, a pass stays a pass, and other quizzes are ignored", () => {
  const r = lessonResults([
    { mode: "lesson:a", total: 8, correct: 7 },
    { mode: "lesson:a", total: 8, correct: 3 },
    { mode: "lesson:b", total: 8, correct: 5 },
    { mode: "mixed", total: 10, correct: 10 },
  ]);
  assert.deepEqual([...r], [["lesson:a", { best: 7, total: 8, passed: true }], ["lesson:b", { best: 5, total: 8, passed: false }]]);
});

test("a missed word leads to its lesson, and results suggest the lesson with the most of them", () => {
  const links = { lessons: [{ slug: "a", title: "A" }, { slug: "b", title: "B" }], words: { x: 0, y: 1, z: 1 } };
  assert.deepEqual(lessonFor(links, "x"), { n: 1, slug: "a", title: "A" });
  assert.equal(lessonFor(links, "unknown"), null);
  assert.equal(bestLesson(links, ["x", "y", "z"]).slug, "b");
  assert.equal(bestLesson(links, ["x", "y"]).slug, "a");
  assert.equal(bestLesson(links, ["x", "x", "y", "z"]).count, 2);
  assert.equal(bestLesson(links, ["unknown"]), null);
});
