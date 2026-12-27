import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lessonTaster, mixed, tasterWords } from "../src/lib/lessons/taster.ts";
import { sameAnswer } from "../src/lib/utils.ts";

const read = (path) => JSON.parse(readFileSync(new URL(`../content/${path}.json`, import.meta.url), "utf8"));

test("words that mean the same are never shown together", () => {
  const cards = [
    { term: "tú", meaning: "you (one person, informal)" },
    { term: "usted", meaning: "you (formal, one person)" },
    { term: "gracias", meaning: "thank you, thanks" },
  ];
  assert.deepEqual(tasterWords(cards).map((c) => c.term), ["tú", "gracias"]);
});

test("the first lesson of every language fills the landing page", () => {
  for (const code of ["ko", "ja", "zh", "es", "de"]) {
    const byKey = new Map(read(`${code}/cards`).map((c) => [c.key, c]));
    const lesson = read(`${code}/lessons`)[0];
    const has_romanization = ["ko", "ja", "zh"].includes(code);
    const t = lessonTaster({ code, name: code, tts_locale: code, has_romanization }, lesson, lesson.words.map((k) => byKey.get(k)));
    assert.equal(t.words.length, 4, code);
    t.words.forEach((a, i) => t.words.slice(i + 1).forEach((b) => assert.ok(!sameAnswer(a, b), `${code}: ${a.term} and ${b.term}`)));
    assert.equal(t.words.every((w) => !!w.romanization), has_romanization, code);
    assert.ok(t.question.options[t.question.answer], code);
    assert.equal(t.dialogue.lines.length, 4, code);
  }
});

test("no meaning starts next to its own word", () => {
  const items = ["a", "b", "c", "d"];
  const out = mixed(items);
  assert.deepEqual([...out].sort(), items);
  out.forEach((x, i) => assert.notEqual(x, items[i]));
});
