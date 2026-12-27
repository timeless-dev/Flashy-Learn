import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bestKey, BOARDS, deal, flip, hide, isBest, memoryWords, missed, newGame, pairsFor, shortMeaning } from "../src/lib/memory.ts";
import { sameAnswer } from "../src/lib/utils.ts";

const tiles = [
  { cardId: "dog", side: "word" },
  { cardId: "cat", side: "english" },
  { cardId: "dog", side: "english" },
  { cardId: "cat", side: "word" },
];
const play = (...places) => places.reduce((g, at) => flip(g, tiles, at), newGame);

test("two cards that belong together are a pair and count as one try", () => {
  const g = play(0, 2);
  assert.deepEqual([...g.found], ["dog"]);
  assert.equal(g.tries, 1);
  assert.equal(missed(g, tiles), false);
});

test("two cards that don't match count as a try and turn back", () => {
  const g = play(0, 1);
  assert.equal(g.found.size, 0);
  assert.equal(g.tries, 1);
  assert.equal(missed(g, tiles), true);
  assert.deepEqual(hide(g).open, []);
  assert.deepEqual(flip(g, tiles, 3).open, [3], "the next flip turns them back too");
});

test("flipping the same card twice, or a found one, changes nothing", () => {
  const one = play(0);
  assert.equal(flip(one, tiles, 0), one);
  assert.equal(one.tries, 0);
  const pair = play(0, 2);
  assert.equal(flip(pair, tiles, 0), pair);
});

test("a whole game", () => {
  const g = play(0, 1, 0, 2, 1, 3);
  assert.equal(g.found.size, 2);
  assert.equal(g.tries, 3);
});

test("the best is the fewest tries, and each board has its own", () => {
  assert.ok(isBest(90, null));
  assert.ok(isBest(80, 90));
  assert.ok(!isBest(90, 90));
  assert.notEqual(bestKey("ko", 50), bestKey("ko", 18));
  assert.notEqual(bestKey("ko", 50), bestKey("ja", 50));
});

test("a board is always made of whole rows", () => {
  assert.equal(pairsFor(10, 200), 50);
  assert.equal(pairsFor(6, 200), 18);
  assert.equal(pairsFor(4, 200), 8);
  assert.equal(pairsFor(10, 43), 40);
  assert.equal(pairsFor(10, 4), 0);
});

test("English cards are short", () => {
  assert.equal(shortMeaning({ type: "word", meaning: "hello; hi (polite)" }), "hello");
  assert.equal(shortMeaning({ type: "word", meaning: "you (one person, informal)" }), "you");
  assert.equal(shortMeaning({ type: "phrase", meaning: "Well, I don't know." }), "Well, I don't know.");
  assert.equal(shortMeaning({ type: "word", meaning: "(particle)" }), "(particle)");
});

test("every language fills the 10 by 10 board with words that can't be confused", () => {
  assert.equal(BOARDS[0].size, 10);
  for (const lang of ["ko", "ja", "zh", "es", "de"]) {
    const all = JSON.parse(readFileSync(new URL(`../content/${lang}/cards.json`, import.meta.url), "utf8")).slice(0, 200);
    const words = memoryWords(all.map((c) => ({ ...c, type: c.type ?? "word", id: c.key })), 50);
    assert.equal(words.length, 50, lang);
    words.forEach((a, i) => words.slice(i + 1).forEach((b) => assert.ok(!sameAnswer(a, b), `${lang}: ${a.term} and ${b.term}`)));
    assert.equal(new Set(words.map(shortMeaning)).size, 50, lang);
    const dealt = deal(words.map((w) => w.id));
    assert.equal(dealt.length, 100);
    for (const w of words) assert.deepEqual(dealt.filter((t) => t.cardId === w.id).map((t) => t.side).sort(), ["english", "word"]);
  }
});
