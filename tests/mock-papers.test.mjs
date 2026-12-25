import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPapers, isPaperKey, PAPER_FORMATS, parsePaperKey, questionNumber, scorePaper, sectionFor } from "../src/lib/mock-papers.ts";

const size = (f) => f.sections.reduce((n, s) => n + s.to - s.from + 1, 0);
const keys = (format, letter = "a") => Array.from({ length: size(PAPER_FORMATS[format]) }, (_, i) => `${format}-${letter}-${String(i + 1).padStart(3, "0")}`);

test("every format's sections follow on from each other", () => {
  for (const [id, f] of Object.entries(PAPER_FORMATS)) {
    let next = 1;
    for (const s of f.sections) {
      assert.equal(s.from, next, `${id} ${s.label}`);
      assert.ok(s.to >= s.from && s.minutes >= 0 && s.points > 0, id);
      next = s.to + 1;
    }
    const max = f.sections.reduce((n, s) => n + s.points, 0);
    assert.ok(f.passMarks.every((m) => m.min <= max), id);
  }
});

test("TOPIK papers are unchanged", () => {
  const one = Array.from({ length: 70 }, (_, i) => `topik1-a-${String(i + 1).padStart(2, "0")}`);
  const two = Array.from({ length: 70 }, (_, i) => `topik1-b-${String(i + 1).padStart(2, "0")}`);
  const papers = buildPapers([...keys("topik2"), ...keys("topik2", "b"), ...two, ...one, "v1-01", "topik1-c-01"]);
  assert.deepEqual(papers.map((p) => `${p.exam} ${p.label}`), ["TOPIK I Mock test A", "TOPIK I Mock test B", "TOPIK II Mock test A", "TOPIK II Mock test B"]);
  assert.deepEqual(papers.map((p) => p.badge), ["A", "B", "A", "B"]);
  assert.deepEqual(papers[0].sections, [{ label: "listening", count: 30 }, { label: "reading", count: 40 }]);
  assert.equal(papers[0].max, 200);
  assert.equal(papers[0].minutes, 100);
  const score = (paper, list, right) => scorePaper(paper, list.map((key, i) => ({ key, correct: i < right })));
  assert.deepEqual([score("topik1-a", one, 70), score("topik1-a", one, 30), score("topik1-a", one, 10)].map((s) => [s.exam, s.total, s.max, s.level]), [
    ["TOPIK I", 200, 200, "Level 2"], ["TOPIK I", 100, 200, "Level 1"], ["TOPIK I", 33, 200, null],
  ]);
  assert.equal(questionNumber("topik2-a-051"), 1);
  assert.equal(questionNumber("topik1-a-31"), 31);
});

test("a single paper per level is shown by its level", () => {
  const papers = buildPapers([...keys("jlptn4"), ...keys("jlptn5")]);
  assert.deepEqual(papers.map((p) => [p.exam, p.label, p.badge]), [["JLPT N5", "Mock test", "N5"], ["JLPT N4", "Mock test", "N4"]]);
});

test("section minimums fail a paper whose total would pass", () => {
  const f = PAPER_FORMATS.jlptn3;
  const listening = f.sections.at(-1);
  const list = keys("jlptn3").map((key, i) => ({ key, correct: i + 1 < listening.from }));
  const s = scorePaper("jlptn3-a", list);
  assert.equal(s.total, 120);
  assert.equal(s.level, null);
  assert.deepEqual(s.short, ["Listening"]);
  const all = scorePaper("jlptn3-a", list.map((a) => ({ ...a, correct: true })));
  assert.deepEqual([all.exam, all.level, all.total, all.short], ["JLPT", "N3", 180, []]);
});

test("keys", () => {
  assert.equal(isPaperKey("jlptn5-a-01"), true);
  assert.equal(isPaperKey("n5-v-01"), false);
  assert.equal(parsePaperKey("goetheb1-a-60")?.number, 60);
  assert.equal(sectionFor("delea1-a", 1)?.id, "reading");
});

test("Goethe A1 and A2 are passed on the total, B1 needs 60% in each part", () => {
  const answers = (format, right) => right.map((n) => ({ key: `${format}-a-${String(n).padStart(3, "0")}`, correct: true }));
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const a1 = scorePaper("goethea1-a", answers("goethea1", [...range(1, 15), ...range(16, 20)]));
  assert.deepEqual([a1.max, a1.total, a1.level], [50, 33, "A1"]);
  const b1 = scorePaper("goetheb1-a", answers("goetheb1", [...range(1, 30), ...range(31, 45)]));
  assert.deepEqual([b1.max, b1.total, b1.level], [200, 150, null]);
});
