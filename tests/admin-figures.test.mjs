import assert from "node:assert/strict";
import { test } from "node:test";
import { cameBack, change, comparable, counted, money, monthName, monthsBetween, readMonth, revenue, share, ticks } from "../src/lib/admin-figures.ts";

test("a share is a whole percentage, and nothing out of nothing is not a number", () => {
  assert.equal(share(38, 100), "38%");
  assert.equal(share(0, 100), "0%");
  assert.equal(share(0, 0), "—");
});

test("a share never rounds up to everybody or down to nobody", () => {
  assert.equal(share(999, 1000), ">99%");
  assert.equal(share(1, 1000), "<1%");
  assert.equal(share(5, 5), "100%");
});

test("a change needs something to compare with", () => {
  assert.equal(change(5, 0), null);
  assert.equal(change(0, 0), null);
  assert.equal(change(15, 10), "+50%");
  assert.equal(change(5, 10), "−50%");
  assert.equal(change(10, 10), "0%");
});

test("a come-back figure waits for 20 people", () => {
  assert.equal(cameBack({ of: 19, came: 19 }), null);
  assert.equal(cameBack({ of: 0, came: 0 }), null);
  assert.equal(cameBack({ of: 20, came: 5 }), "25%");
});

test("revenue is visits by the thousand times the rate", () => {
  assert.equal(revenue(9800, 10), 98);
  assert.equal(revenue(0, 10), 0);
  assert.equal(money(98), "$98");
  assert.equal(money(4.5), "$4.50");
  assert.equal(money(1234.5), "$1,235");
});

test("axis steps are whole, round numbers that reach the highest bar", () => {
  assert.deepEqual(ticks(0), [0, 1]);
  assert.deepEqual(ticks(1), [0, 1]);
  assert.deepEqual(ticks(3), [0, 1, 2, 3]);
  assert.deepEqual(ticks(7), [0, 2, 4, 6, 8]);
  assert.deepEqual(ticks(240), [0, 100, 200, 300]);
});

test("counts are readable and agree with their word", () => {
  assert.equal(counted(7764, "word"), "7,764 words");
  assert.equal(counted(1, "match", "matches"), "1 match");
});

test("months", () => {
  assert.equal(monthName("2026-12"), "December 2026");
  assert.deepEqual(monthsBetween("2026-11", "2027-02"), ["2027-02", "2027-01", "2026-12", "2026-11"]);
  assert.deepEqual(monthsBetween("2027-03", "2027-02"), ["2027-02"]);
  assert.equal(readMonth("2026-11", "2026-12"), "2026-11");
  assert.equal(readMonth("2027-01", "2026-12"), "2026-12"); // the future has no figures
  assert.equal(readMonth("2026-13", "2026-12"), "2026-12");
  assert.equal(readMonth(null, "2026-12"), "2026-12");
});

test("last month is only comparable when all of it was counted", () => {
  assert.equal(comparable("2026-11-09", "2026-12"), false);
  assert.equal(comparable("2026-11-01", "2026-12"), true);
  assert.equal(comparable("2026-10-20", "2026-12"), true);
  assert.equal(comparable("2026-12-31", "2027-01"), false);
  assert.equal(comparable("2026-12-01", "2027-01"), true);
  assert.equal(comparable(null, "2026-12"), false);
});
