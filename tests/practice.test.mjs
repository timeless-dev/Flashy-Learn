import assert from "node:assert/strict";
import { test } from "node:test";
import { afterPractice, FIRST_SESSION, newWordsLeft, planPractice, topLevel } from "../src/lib/progress/practice.ts";
import { getScheduler, statusOf } from "../src/lib/progress/srs.ts";

const card = { id: "c1", language_code: "ko", level_slug: "topik-1", topic_slugs: ["food"] };
const NOW = new Date("2026-12-27T10:00:00Z");
const later = (ms) => new Date(NOW.getTime() + ms);
const rec = (id, state, dueInDays) => [id, { card_id: id, state, stability: 5, due: later(dueInDays * 86_400_000).toISOString() }];

test("one right answer starts a new word, the second makes it learned", async () => {
  const s = await getScheduler();
  const once = afterPractice(s, undefined, card, NOW);
  assert.equal(statusOf(once), "learning");
  assert.equal(once.level_slug, "topik-1");
  const twice = afterPractice(s, once, card, later(30_000));
  assert.equal(twice.state, 2, "learned, as the progress page and ranked exams count it");
});

test("a learned word that isn't due yet keeps its schedule", async () => {
  const s = await getScheduler();
  const learned = afterPractice(s, afterPractice(s, undefined, card, NOW), card, later(1000));
  assert.equal(afterPractice(s, learned, card, later(2000)), null);
});

test("a learned word that is due counts as reviewed", async () => {
  const s = await getScheduler();
  const learned = afterPractice(s, afterPractice(s, undefined, card, NOW), card, later(1000));
  const at = new Date(new Date(learned.due).getTime() + 1000);
  const next = afterPractice(s, learned, card, at);
  assert.equal(next.state, 2);
  assert.ok(new Date(next.due) > at);
});

test("someone new practises only the first words of the language", () => {
  assert.deepEqual(planPractice(new Map(), 10, NOW), { ids: [], fresh: 10 });
});

test("words already met come first, and only the gap is filled", () => {
  const { ids, fresh } = planPractice(new Map([rec("a", 1, 0), rec("b", 2, 9), rec("c", 2, -1)]), 10, NOW);
  assert.deepEqual([...ids].sort(), ["a", "b", "c"]);
  assert.deepEqual([...ids.slice(0, 2)].sort(), ["a", "c"], "unfinished and due words before settled ones");
  assert.equal(fresh, 7);
});

test("with plenty of unfinished words nothing new is added", () => {
  const states = new Map(Array.from({ length: 20 }, (_, i) => rec(`w${i}`, 1, 0)));
  const plan = planPractice(states, 10, NOW);
  assert.equal(plan.ids.length, 10);
  assert.equal(new Set(plan.ids).size, 10);
  assert.equal(plan.fresh, 0);
});

test("once every met word is settled a few new ones join, so quizzes don't repeat forever", () => {
  const states = new Map(Array.from({ length: 20 }, (_, i) => rec(`w${i}`, 2, 9)));
  const plan = planPractice(states, 10, NOW);
  assert.equal(plan.ids.length, 7);
  assert.equal(plan.fresh, 3);
});

test("the first session is small, later ones follow the setting", () => {
  assert.equal(newWordsLeft(10, 0, 0), FIRST_SESSION);
  assert.equal(newWordsLeft(3, 0, 0), 3);
  assert.equal(newWordsLeft(10, 5, 5), 5);
  assert.equal(newWordsLeft(10, 0, 40), 10);
  assert.equal(newWordsLeft(10, 12, 40), 0);
});

test("wrong answers come from the level most of the words are in", () => {
  assert.equal(topLevel([{ level_slug: "a" }, { level_slug: "b" }, { level_slug: "b" }]), "b");
  assert.equal(topLevel([{ level_slug: null }]), null);
});
