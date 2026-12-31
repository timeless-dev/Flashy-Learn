import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import nextConfig from "../next.config.ts";
import { findLanguages } from "../src/lib/language-search.ts";
import { GAMES, MODES, modeHref } from "../src/lib/modes.ts";

const read = (path) => JSON.parse(readFileSync(new URL(`../content/${path}.json`, import.meta.url), "utf8"));
const languages = read("languages").map((l) => ({ ...l, exam: read(`${l.code}/exams`)[0].name }));
const found = (query) => findLanguages(languages, query).map((l) => l.code);

test("matching and filling blanks are practice, not games", () => {
  const practice = MODES.map((m) => m.id);
  for (const id of ["flashcards", "match", "cloze"]) assert.ok(practice.includes(id), id);
  for (const g of GAMES) assert.ok(!practice.includes(g.id), g.id);
});

test("every way to practise has a page to open straight away", () => {
  for (const m of MODES) assert.ok(existsSync(new URL(`../src/app/[lang]/(focus)/${m.path}/page.tsx`, import.meta.url)), m.path);
  assert.equal(modeHref("ja", MODES.find((m) => m.id === "listening")), "/ja/quiz?type=listening");
});

test("every game has a page under /games, and keeps a topic or level", () => {
  for (const g of GAMES) {
    assert.match(g.path, /^games\/[a-z-]+$/);
    assert.ok(existsSync(new URL(`../src/app/[lang]/(focus)/${g.path}/page.tsx`, import.meta.url)), g.path);
  }
  assert.equal(modeHref("ko", GAMES[0], { topic: "food" }), "/ko/games/memory?topic=food");
});

test("the old address of Memory leads to the new one", async () => {
  const rule = (await nextConfig.redirects()).find((r) => r.source.endsWith("/memory"));
  assert.equal(rule.destination, "/:lang/games/memory");
});

test("no search shows every language, in order", () => {
  assert.deepEqual(found(""), languages.map((l) => l.code));
  assert.deepEqual(found("   "), languages.map((l) => l.code));
});

test("a language is found by its English name, own name, exam or another name", () => {
  assert.deepEqual(found("korean"), ["ko"]);
  assert.deepEqual(found(" KOR "), ["ko"]);
  assert.deepEqual(found("한국어"), ["ko"]);
  assert.deepEqual(found("日本"), ["ja"]);
  assert.deepEqual(found("espanol"), ["es"]);
  assert.deepEqual(found("Español"), ["es"]);
  assert.deepEqual(found("jlpt"), ["ja"]);
  assert.deepEqual(found("mandarin"), ["zh"]);
  assert.deepEqual(found("learn german"), ["de"]);
});

test("the start of a word counts, the middle doesn't", () => {
  assert.deepEqual(found("an"), []);
  assert.deepEqual(found("nese"), []);
});

test("a language that isn't here finds nothing", () => {
  assert.deepEqual(found("klingon"), []);
  assert.deepEqual(found("(*"), []);
});
