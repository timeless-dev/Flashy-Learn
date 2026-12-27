import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS, readSettings } from "../src/lib/progress/types.ts";
import { practiceWords, sessionWords } from "../src/lib/session-words.ts";
import { showsRomanization } from "../src/lib/study-text.ts";

test("a new learner sees romanization from the start", () => {
  assert.equal(readSettings(null).romanization, "always");
  assert.equal(readSettings({}).romanization, "always");
});

test("romanization that was turned off stays off", () => {
  assert.equal(readSettings({ romanization: "never" }).romanization, "never");
  assert.equal(readSettings({ ...DEFAULT_SETTINGS, romanization: "never" }).romanization, "never");
});

test("the old default moves to the new one, and the learner's other settings stay", () => {
  // Saved before the change: any setting saved then stored the old default along with it.
  const old = { dailyGoal: 50, newPerDay: 5, romanization: "after-reveal", autoplayAudio: false, speechRate: 0.7, direction: "mixed", sessionSize: 10 };
  assert.deepEqual(readSettings(old), { ...old, romanization: "always", version: 2 });
});

test("'after reveal' chosen since the change is kept", () => {
  const saved = JSON.parse(JSON.stringify({ ...readSettings(null), romanization: "after-reveal" }));
  assert.equal(readSettings(saved).romanization, "after-reveal");
});

test("romanization follows the setting before and after the answer", () => {
  assert.equal(showsRomanization("always", true, false), true);
  assert.equal(showsRomanization("after-reveal", true, false), false);
  assert.equal(showsRomanization("after-reveal", true, true), true);
  assert.equal(showsRomanization("never", true, true), false);
});

test("Spanish and German word forms wait for the answer, whatever the setting", () => {
  for (const mode of ["always", "after-reveal", "never"]) {
    assert.equal(showsRomanization(mode, false, false), false, mode);
    assert.equal(showsRomanization(mode, false, true), true, mode);
  }
});

const item = (id, kind) => ({ kind, card: { id } });

test("the preview lists every word of the session once: new ones, then known ones", () => {
  const queue = [item("a", "review"), item("b", "new"), item("c", "learning"), item("d", "new")];
  const { fresh, known } = sessionWords(queue);
  assert.deepEqual(fresh.map((c) => c.id), ["b", "d"]);
  assert.deepEqual(known.map((c) => c.id), ["a", "c"]);
  assert.deepEqual([...fresh, ...known].map((c) => c.id).sort(), queue.map((q) => q.card.id).sort());
  assert.equal(fresh[0], queue[1].card, "the very same card, not a second lookup");
});

test("a word queued twice is listed once", () => {
  const { fresh, known } = sessionWords([item("a", "new"), item("b", "review"), item("a", "learning")]);
  assert.deepEqual(fresh.map((c) => c.id), ["a"]);
  assert.deepEqual(known.map((c) => c.id), ["b"]);
});

test("before a quiz or game, words already met are listed apart from new ones", () => {
  const { fresh, known } = practiceWords([{ id: "a" }, { id: "b" }, { id: "c" }], new Set(["b", "z"]));
  assert.deepEqual(fresh.map((c) => c.id), ["a", "c"]);
  assert.deepEqual(known.map((c) => c.id), ["b"]);
});
