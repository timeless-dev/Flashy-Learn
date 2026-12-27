import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { bestRound, keepAttempts, oldBests, roundAttempt } from "../src/lib/games.ts";
import { createRemoteStore } from "../src/lib/progress/supabase-store.ts";
import { addUser, asUser, one, openDb, rows, scratch } from "./db/helper.mjs";

const big = { game: "memory", lang: "ko", pairs: 50 };
const small = { game: "memory", lang: "ko", pairs: 8 };
const match = { game: "match", lang: "ko", topic: "food", level: null };
const round = (board, tries, ms = 1000) => roundAttempt(board, { tries, pairs: board.pairs ?? 6, ms });

const storage = () => {
  const items = new Map();
  return {
    get length() {
      return items.size;
    },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, String(v)),
    removeItem: (k) => void items.delete(k),
  };
};

test("each board has its own best: tries in Memory, time in Match pairs", () => {
  const all = [round(big, 90), round(big, 80), round(small, 12), round(match, 6, 9000), round(match, 9, 7000), round({ ...match, topic: null }, 6, 100)];
  assert.equal(bestRound(all, big), 80);
  assert.equal(bestRound(all, small), 12);
  assert.equal(bestRound(all, match), 7000);
  assert.equal(bestRound(all, { ...big, lang: "ja" }), null);
});

test("a full browser forgets old quizzes, but no lesson and no best round", () => {
  const quiz = (n) => ({ language_code: "ko", mode: "mixed", topic_slug: null, level_slug: null, total: 10, correct: n, duration_ms: 1 });
  const lesson = { ...quiz(8), mode: "lesson:say-hello" };
  const best = round(big, 60);
  const kept = keepAttempts([lesson, best, round(big, 70), quiz(1), quiz(2), quiz(3)], 2);
  assert.deepEqual(kept, [lesson, best, quiz(2), quiz(3)]);
});

test("bests saved before rounds were become rounds", () => {
  const got = oldBests([
    ["flashy:v1:memory-best:ko:50", "77"],
    ["flashy:v1:match-best:ko:food:", "8200"],
    ["flashy:v1:match-best:ko::", "nonsense"],
    ["flashy:v1:settings", "{}"],
  ]);
  assert.equal(got.length, 2);
  assert.equal(bestRound(got, big), 77);
  assert.equal(bestRound(got, match), 8200);
});

test("in the browser, old bests are taken over once and go along to an account", async () => {
  globalThis.window = { localStorage: storage() };
  try {
    const { localStore } = await import("../src/lib/progress/local-store.ts");
    window.localStorage.setItem("flashy:v1:memory-best:ko:50", "77");
    assert.equal(await localStore.loadBest(big), 77);
    assert.equal(window.localStorage.getItem("flashy:v1:memory-best:ko:50"), null);
    await localStore.recordQuiz(round(big, 70));
    assert.equal(await localStore.loadBest(big), 70);
    assert.deepEqual(localStore.attemptsToMove().map((a) => a.total), [77, 70]);
  } finally {
    delete globalThis.window;
  }
});

test("an account is asked for the best of exactly this board", async () => {
  const asked = [];
  const reply = (value) => async (url) => {
    asked.push(new URL(url));
    return new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } });
  };
  const store = (value) => createRemoteStore(createClient("http://db.test", "key", { global: { fetch: reply(value) }, auth: { persistSession: false } }), "me");
  assert.equal(await store([{ total: 80, duration_ms: 5 }]).loadBest(big), 80);
  assert.equal(await store([{ total: 6, duration_ms: 7000 }]).loadBest(match), 7000);
  assert.equal(await store([]).loadBest(big), null);
  const memory = asked[0].searchParams;
  assert.equal(memory.get("user_id"), "eq.me");
  assert.equal(memory.get("mode"), "eq.game:memory");
  assert.equal(memory.get("correct"), "eq.50");
  assert.equal(memory.get("order"), "total.asc");
  const pairs = asked[1].searchParams;
  assert.equal(pairs.get("topic_slug"), "eq.food");
  assert.equal(pairs.get("level_slug"), "is.null");
  assert.equal(pairs.get("order"), "duration_ms.asc");
});

test("the database takes a learner's rounds and shows them to nobody else", async () => {
  const db = await openDb();
  await scratch(db, async () => {
    const me = await addUser(db, "me@example.com");
    const other = await addUser(db, "other@example.com");
    const r = { ...round(big, 80, 61_000), user_id: me };
    const cols = Object.keys(r);
    const insert = `insert into public.quiz_attempts (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`;
    await asUser(db, me, () => db.query(insert, Object.values(r)));
    const mine = await asUser(db, me, () => rows(db, "select mode, total, correct, duration_ms from public.quiz_attempts"));
    assert.deepEqual(mine, [{ mode: "game:memory", total: 80, correct: 50, duration_ms: 61_000 }]);
    assert.equal(Number(await asUser(db, other, () => one(db, "select count(*) from public.quiz_attempts"))), 0);
  });
});
