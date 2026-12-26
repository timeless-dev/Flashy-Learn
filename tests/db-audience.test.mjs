import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { addContent, addUser, asGuest, asUser, one, openDb, rows, scratch } from "./db/helper.mjs";

const db = await openDb();

const setup = (fn) =>
  scratch(db, async () => {
    await addContent(db, 1);
    const admin = await addUser(db, "admin@example.com", { admin: true });
    const audience = (month, now) => asUser(db, admin, () => one(db, "select admin_audience($1, $2)", [month, now]));
    const overview = (now) => asUser(db, admin, () => one(db, "select admin_overview($1)", [now]));
    await fn({ admin, audience, overview });
  });

/** A visitor with one visit at each of the given moments (UTC). */
async function visitor(times, visit = {}, internal = false) {
  const id = randomUUID();
  await db.query("insert into visitors (id, first_seen, last_seen, internal) values ($1, $2, $3, $4)", [id, times[0], times.at(-1), internal]);
  for (const t of times)
    await db.query("insert into visits (visitor_id, started_at, last_at, pages, country, device, source, languages) values ($1, $2, $2, $3, $4, $5, $6, $7)", [
      id, t, visit.pages ?? 1, visit.country ?? "NP", visit.device ?? "phone", visit.source ?? "direct", visit.languages ?? [],
    ]);
  return id;
}

const record = (id, { lang = null, country = "NP", device = "phone", source = "direct" } = {}) =>
  db.query("select record_visit($1, $2, $3, $4, $5)", [id, lang, country, device, source]);

test("a gap over 30 minutes starts a new visit", () =>
  setup(async () => {
    const id = randomUUID();
    await asGuest(db, () => record(id));
    await db.exec("update visits set started_at = started_at - interval '29 minutes', last_at = last_at - interval '29 minutes'");
    await asGuest(db, () => record(id));
    assert.deepEqual(await rows(db, "select pages from visits"), [{ pages: 2 }]);
    await db.exec("update visits set started_at = started_at - interval '31 minutes', last_at = last_at - interval '31 minutes'");
    await asGuest(db, () => record(id));
    assert.deepEqual(await rows(db, "select pages from visits order by started_at"), [{ pages: 2 }, { pages: 1 }]);
    assert.equal(await one(db, "select count(*)::int from visitors"), 1);
  }));

test("only known devices, countries and languages are kept, and sources are shortened", () =>
  setup(async () => {
    const id = randomUUID();
    await asGuest(db, () => record(id, { lang: "ko", country: "np", device: "toaster", source: "x".repeat(300) }));
    await asGuest(db, () => record(id, { lang: "xx" }));
    await asGuest(db, () => record(id, { lang: "ja" }));
    await asGuest(db, () => record(id, { lang: "ko" }));
    const [v] = await rows(db, "select country, device, length(source) as source, languages, pages from visits");
    assert.deepEqual(v, { country: "NP", device: null, source: 100, languages: ["ko", "ja"], pages: 4 });
    await asGuest(db, () => record(randomUUID(), { country: "Nepal", source: null }));
    assert.equal(await one(db, "select count(*)::int from visits where country is null and source = 'direct'"), 1);
  }));

test("an admin's visitor is internal and leaves every figure, earlier visits too", () =>
  setup(async ({ admin, audience }) => {
    const id = await visitor(["2026-01-10 10:00Z", "2026-01-12 10:00Z"], { languages: ["ko"] });
    assert.equal((await audience("2026-01-01", "2026-03-01Z")).visitors, 1);
    await asUser(db, admin, () => record(id));
    assert.equal(await one(db, "select internal from visitors"), true);
    const a = await audience("2026-01-01", "2026-03-01Z");
    assert.deepEqual(
      [a.visitors, a.new, a.returning, a.visits, a.pages, a.back.d1.of, a.countries, a.languages, a.sources, a.devices, a.since],
      [0, 0, 0, 0, 0, 0, [], [], [], [], null],
    );
    await asGuest(db, () => record(id));
    assert.equal(await one(db, "select count(*)::int from visits"), 2, "nothing more is stored for it");
  }));

test("a visit belongs to the month it started in", () =>
  setup(async ({ audience }) => {
    const id = await visitor(["2026-01-31 23:50Z"], { pages: 3 });
    await db.query("update visits set last_at = '2026-02-01 00:10Z' where visitor_id = $1", [id]);
    const jan = await audience("2026-01-01", "2026-03-01Z");
    const feb = await audience("2026-02-01", "2026-03-01Z");
    assert.deepEqual([jan.visits, jan.visitors, jan.pages], [1, 1, 3]);
    assert.deepEqual([feb.visits, feb.visitors, feb.pages], [0, 0, 0]);
  }));

test("new, returning, days and weeks", () =>
  setup(async ({ audience }) => {
    await visitor(["2026-01-05 08:00Z", "2026-01-05 20:00Z", "2026-01-07 08:00Z"]); // new and returning
    await visitor(["2026-01-05 09:00Z", "2026-01-05 12:00Z"]); // new, one day only
    await visitor(["2025-12-20 09:00Z", "2026-01-20 09:00Z"]); // returning only
    await visitor(["2025-12-20 09:00Z"]); // not there in January
    const a = await audience("2026-01-01", "2026-03-01Z");
    assert.deepEqual([a.visitors, a.new, a.returning, a.visits], [3, 2, 2, 6]);
    assert.equal(a.days.length, 31);
    assert.deepEqual(a.days.filter((d) => d.visitors), [
      { day: "2026-01-05", visitors: 2 },
      { day: "2026-01-07", visitors: 1 },
      { day: "2026-01-20", visitors: 1 },
    ]);
    assert.deepEqual(a.weeks.map((w) => [w.week, w.to, w.visitors]), [
      ["2026-01-01", "2026-01-04", 0],
      ["2026-01-05", "2026-01-11", 2],
      ["2026-01-12", "2026-01-18", 0],
      ["2026-01-19", "2026-01-25", 1],
      ["2026-01-26", "2026-01-31", 0],
    ]);
    assert.equal(a.since, "2025-12-20");
  }));

test("the current month stops at today", () =>
  setup(async ({ audience }) => {
    await visitor(["2026-01-05 08:00Z"]);
    const a = await audience("2026-01-01", "2026-01-06 09:00Z");
    assert.equal(a.days.length, 6);
    assert.equal(a.days.at(-1).day, "2026-01-06");
    assert.deepEqual(a.weeks.map((w) => w.to), ["2026-01-04", "2026-01-06"]);
  }));

test("came back after 7 days counts day 7 or later, of everyone first seen early enough", () =>
  setup(async ({ audience }) => {
    await visitor(["2026-01-23 23:00Z", "2026-01-30 01:00Z"]); // day 7: came
    await visitor(["2026-01-23 10:00Z", "2026-01-29 10:00Z"]); // day 6: didn't
    await visitor(["2026-01-28 10:00Z", "2026-01-31 10:00Z"]); // too recent for 7 days
    const { back } = await audience("2026-01-01", "2026-03-01Z");
    assert.deepEqual(back.d7, { of: 2, came: 1 });
    assert.deepEqual(back.d1, { of: 3, came: 3 });
    assert.deepEqual(back.d30, { of: 0, came: 0 });
  }));

test("a past month's figures never change", () =>
  setup(async ({ audience }) => {
    await visitor(["2026-01-10 10:00Z", "2026-01-12 10:00Z"]);
    await visitor(["2026-01-15 10:00Z"]);
    const then = await audience("2026-01-01", "2026-01-31 23:59:59Z");
    await visitor(["2026-02-10 10:00Z"]);
    await db.exec("insert into visits (visitor_id, started_at, last_at) select id, '2026-02-20 10:00Z', '2026-02-20 10:00Z' from visitors");
    const later = await audience("2026-01-01", "2026-03-15Z");
    assert.deepEqual(later, then);
    assert.deepEqual(then.back.d1, { of: 2, came: 1 });
  }));

test("country, device, language and source count visitors, largest first", () =>
  setup(async ({ audience }) => {
    await visitor(["2026-01-05 08:00Z", "2026-01-06 08:00Z"], { country: "NP", device: "phone", languages: ["ko", "ja"], source: "google.com" });
    await visitor(["2026-01-05 08:00Z"], { country: "NP", device: "computer", languages: ["ko"] });
    await visitor(["2026-01-05 08:00Z"], { country: "IN", device: "phone" });
    const a = await audience("2026-01-01", "2026-03-01Z");
    assert.deepEqual(a.countries, [{ name: "NP", visitors: 2 }, { name: "IN", visitors: 1 }]);
    assert.deepEqual(a.devices, [{ name: "phone", visitors: 2 }, { name: "computer", visitors: 1 }]);
    assert.deepEqual(a.languages, [{ name: "ko", visitors: 2 }, { name: "ja", visitors: 1 }]);
    assert.deepEqual(a.sources, [{ name: "direct", visitors: 2 }, { name: "google.com", visitors: 1 }]);
  }));

test("active learners leave out admins, days before the account, and days without study", () =>
  setup(async ({ admin, audience }) => {
    const study = (user, day, reviews = 5) =>
      db.query("insert into daily_activity (user_id, language_code, day, reviews) values ($1, 'ko', $2, $3)", [user, day, reviews]);
    const a = await addUser(db, "a@example.com", { created: "2026-01-10 12:00Z" });
    const b = await addUser(db, "b@example.com", { created: "2026-01-10 12:00Z" });
    await study(a, "2025-12-30"); // copied from before the account
    await study(a, "2026-01-10");
    await study(a, "2026-01-11");
    await study(a, "2026-02-01");
    await study(b, "2026-02-02");
    await study(b, "2026-01-20", 0); // undone again
    await study(admin, "2026-01-15");
    const { learners } = await audience("2026-02-01", "2026-03-01Z");
    assert.equal(learners.length, 12);
    assert.equal(learners[0].month, "2025-03-01");
    assert.deepEqual(learners.slice(-3), [
      { month: "2025-12-01", count: 0 },
      { month: "2026-01-01", count: 1 },
      { month: "2026-02-01", count: 2 },
    ]);
  }));

test("the overview compares the same number of days", () =>
  setup(async ({ overview }) => {
    await visitor(["2026-02-10 23:00Z", "2026-02-11 08:00Z"]);
    await visitor(["2026-02-28 23:00Z"]);
    await visitor(["2026-03-02 10:00Z"], { pages: 4 });
    await addUser(db, "march@example.com", { created: "2026-03-03" });
    await addUser(db, "feb@example.com", { created: "2026-02-11" });
    const tenth = await overview("2026-03-10 12:00Z");
    assert.deepEqual(tenth.now, { visitors: 1, new: 1, returning: 0, visits: 1, pages: 4, signups: 1 });
    assert.deepEqual(tenth.before, { visitors: 1, new: 1, returning: 0, visits: 1, pages: 1, signups: 0 });
    const last = await overview("2026-03-31 12:00Z");
    assert.deepEqual(last.before, { visitors: 2, new: 2, returning: 1, visits: 3, pages: 3, signups: 1 });
  }));

test("an empty month gives zeros and empty lists", () =>
  setup(async ({ audience, overview }) => {
    const a = await audience("2026-02-01", "2026-03-01Z");
    assert.deepEqual([a.visitors, a.new, a.returning, a.visits, a.pages], [0, 0, 0, 0, 0]);
    assert.deepEqual(a.back, { d1: { of: 0, came: 0 }, d7: { of: 0, came: 0 }, d30: { of: 0, came: 0 } });
    assert.deepEqual([a.countries, a.devices, a.languages, a.sources], [[], [], [], []]);
    assert.equal(a.since, null);
    const o = await overview("2026-03-01 00:00Z");
    assert.equal(o.now.visitors, 0);
    assert.equal(o.open_reports, 0);
    assert.deepEqual(o.log, []);
  }));

test("the overview shows the latest 20 changes with who made them", () =>
  setup(async ({ admin, overview }) => {
    const word = await one(db, "select id from cards");
    for (let i = 0; i < 21; i++) await asUser(db, admin, () => db.query("select admin_set_word_hidden($1, $2)", [word, i % 2 === 0]));
    const { log } = await overview("2026-03-01Z");
    assert.equal(log.length, 20);
    assert.equal(log[0].admin, "admin@example.com");
    assert.equal(log[0].label, "term1");
    assert.deepEqual(log[0].after, { hidden: true });
  }));

test("the overview says when counting began, so a part of a month is never compared with a whole one", () =>
  setup(async ({ overview }) => {
    assert.equal((await overview("2026-12-26T12:00:00Z")).since, null);
    await visitor(["2026-11-09T23:30:00Z", "2026-12-02T10:00:00Z"]);
    await visitor(["2026-10-01T10:00:00Z"], {}, true);
    assert.equal((await overview("2026-12-26T12:00:00Z")).since, "2026-11-09");
  }));

test("a day takes at most 10,000 new visitors; the ones already known still count", () =>
  setup(async () => {
    const known = await visitor(["2026-01-01 10:00Z"]);
    await db.exec("insert into visitors (id, first_seen) select gen_random_uuid(), now() from generate_series(1, 9999)");
    await asGuest(db, () => record(randomUUID()));
    await asGuest(db, () => record(randomUUID()));
    assert.equal(await one(db, "select count(*)::int from visitors where id <> $1", [known]), 10000);
    await asGuest(db, () => record(known));
    assert.equal(await one(db, "select count(*)::int from visits where visitor_id = $1", [known]), 2);
  }));
