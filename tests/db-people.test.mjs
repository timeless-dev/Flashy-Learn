import assert from "node:assert/strict";
import { test } from "node:test";
import { addContent, addUser, asGuest, asUser, learn, one, openDb, scratch } from "./db/helper.mjs";

const db = await openDb();

const setup = (n, fn) =>
  scratch(db, async () => {
    const id = await addContent(db, n);
    const admin = await addUser(db, "admin@example.com", { admin: true });
    await fn({ id, admin, call: (sql, args) => asUser(db, admin, () => one(db, sql, args)) });
  });

const report = (card, reason = "meaning", note = null) => db.query("select report_word($1, $2, $3)", [card, reason, note]);
const openReports = () => one(db, "select count(*)::int from word_reports where status = 'open'");

/** A learner with a nickname and points on the Korean board. */
async function player(email, nickname) {
  const user = await addUser(db, email);
  await asUser(db, user, () => db.query("select set_ranked_nickname($1)", [nickname]));
  await db.query("insert into ranked_sets (user_id, language_code, number, best, best_tries, best_at) values ($1, 'ko', 1, 5, 1, now())", [user]);
  return user;
}
const board = async () => (await asGuest(db, () => one(db, "select leaderboard('ko')"))).rows.map((r) => r.nickname);

test("an account can have one open report per word", () =>
  setup(2, async ({ id, call }) => {
    const user = await addUser(db, "learner@example.com");
    await asUser(db, user, () => report(id["word-1"], "example", "The example is about pears."));
    await assert.rejects(asUser(db, user, () => report(id["word-1"])), { message: "You already reported this word. Thank you!" });
    await asUser(db, user, () => report(id["word-2"]));
    await call("select admin_resolve_reports($1, 'fixed')", [id["word-1"]]);
    await asUser(db, user, () => report(id["word-1"]));
    assert.equal(await openReports(), 2);
  }));

test("a word can have ten open reports", () =>
  setup(1, async ({ id }) => {
    for (let i = 0; i < 10; i++) await asGuest(db, () => report(id["word-1"]));
    await assert.rejects(asGuest(db, () => report(id["word-1"])), /already on our list/);
    assert.equal(await openReports(), 10);
  }));

test("guests can send 200 reports a day, accounts aren't affected", () =>
  setup(22, async ({ id }) => {
    await db.query(
      "insert into word_reports (card_id, reason, status) select $1, 'other', 'dismissed' from generate_series(1, 199)",
      [id["word-1"]],
    );
    await asGuest(db, () => report(id["word-2"]));
    await assert.rejects(asGuest(db, () => report(id["word-3"])), /tomorrow/);
    const user = await addUser(db, "learner@example.com");
    await asUser(db, user, () => report(id["word-3"]));
    await db.exec("update word_reports set created_at = created_at - interval '1 day'");
    await asGuest(db, () => report(id["word-4"]));
  }));

test("a note has at most 500 characters, and the reason and word must exist", () =>
  setup(2, async ({ id, call }) => {
    await asGuest(db, () => report(id["word-1"], "other", "é".repeat(500)));
    await assert.rejects(asGuest(db, () => report(id["word-1"], "other", "x".repeat(501))), /500 characters/);
    await assert.rejects(asGuest(db, () => report(id["word-1"], "spam")), /reason/);
    await call("select admin_set_word_hidden($1, true)", [id["word-2"]]);
    await assert.rejects(asGuest(db, () => report(id["word-2"])), /isn't on the site/);
  }));

test("reports are grouped by word, most reported first, and settled together", () =>
  setup(2, async ({ id, admin, call }) => {
    await asGuest(db, () => report(id["word-1"], "reading"));
    await asGuest(db, () => report(id["word-2"], "meaning", "should be water"));
    await asGuest(db, () => report(id["word-2"], "other"));
    const inbox = await call("select admin_reports('open')");
    assert.deepEqual(inbox.map((w) => [w.card_id, w.term, w.count]), [[id["word-2"], "term2", 2], [id["word-1"], "term1", 1]]);
    assert.deepEqual(inbox[0].reports.map((r) => r.note).sort(), ["should be water", null].sort());

    await call("select admin_resolve_reports($1, 'dismissed')", [id["word-2"]]);
    assert.equal((await call("select admin_reports('open')")).length, 1);
    assert.equal((await call("select admin_reports('dismissed')"))[0].count, 2);
    assert.equal(await one(db, "select resolved_by from word_reports where status = 'dismissed' limit 1"), admin);
    assert.equal(await one(db, "select count(*)::int from admin_log"), 1);
    await assert.rejects(call("select admin_resolve_reports($1, 'open')", [id["word-1"]]), /fixed or dismissed/);
  }));

test("blocking signs an account out and takes it off the board; unblocking reverses it", () =>
  setup(1, async ({ call }) => {
    const user = await player("rude@example.com", "Rude");
    await player("kind@example.com", "Kind");
    await db.query("insert into auth.sessions (user_id) values ($1)", [user]);
    await call("select admin_set_blocked($1, true)", [user]);
    assert.equal(await one(db, "select banned_until > now() + interval '99 years' and isfinite(banned_until) from auth.users where id = $1", [user]), true);
    assert.equal(await one(db, "select count(*)::int from auth.sessions"), 0);
    assert.deepEqual(await board(), ["Kind"]);
    await call("select admin_set_blocked($1, false)", [user]);
    assert.equal(await one(db, "select banned_until from auth.users where id = $1", [user]), null);
    assert.deepEqual((await board()).sort(), ["Kind", "Rude"]);
    assert.equal(await one(db, "select count(*)::int from admin_log"), 2);
  }));

test("an admin can't be blocked", () =>
  setup(1, async ({ admin, call }) => {
    await assert.rejects(call("select admin_set_blocked($1, true)", [admin]), /admin/i);
  }));

test("a renamed nickname follows the rules and is locked", () =>
  setup(1, async ({ call }) => {
    const user = await player("rude@example.com", "Rude");
    await player("kind@example.com", "Kind");
    const rename = (name) => call("select admin_rename_player($1, $2)", [user, name]);
    await assert.rejects(rename("x"), { message: "Use 2 to 20 characters." });
    await assert.rejects(rename("a@b.c"), { message: "You can't use that character in a nickname." });
    await assert.rejects(rename("kind"), { message: "That nickname is taken." });
    assert.equal(await rename("  Learner   7 "), "Learner 7");
    await assert.rejects(asUser(db, user, () => db.query("select set_ranked_nickname('Rude')")), {
      message: "Your nickname was changed by a moderator and can't be edited.",
    });
    assert.deepEqual((await board()).sort(), ["Kind", "Learner 7"]);
    const nobody = await addUser(db, "new@example.com");
    await assert.rejects(call("select admin_rename_player($1, 'Someone')", [nobody]), /no nickname/);
  }));

test("choosing a nickname still works as before", () =>
  setup(1, async () => {
    const a = await player("a@example.com", "Anna");
    assert.equal(await asUser(db, a, () => one(db, "select set_ranked_nickname(' Ann ')")), "Ann");
    const b = await addUser(db, "b@example.com");
    await assert.rejects(asUser(db, b, () => db.query("select set_ranked_nickname('ann')")), { message: "That nickname is taken." });
    await assert.rejects(asGuest(db, () => db.query("select set_ranked_nickname('Bob')")), { code: "42501" });
  }));

test("users can be searched by email or nickname, with % and _ as plain characters", () =>
  setup(3, async ({ id, admin, call }) => {
    const user = await player("some_one@example.com", "Star");
    await addUser(db, "someone@example.com");
    await learn(db, user, [id["word-1"], id["word-2"]]);
    await learn(db, user, [id["word-3"]], { state: 1 });
    const find = (s, limit = 50, offset = 0) => call("select admin_users($1, $2, $3)", [s, limit, offset]);
    assert.equal((await find("")).total, 3);
    assert.equal((await find("%")).total, 0);
    assert.deepEqual((await find("_one")).rows.map((r) => r.email), ["some_one@example.com"]);
    const [u] = (await find("sTAR")).rows;
    assert.deepEqual([u.id, u.languages, u.words, u.nickname, u.locked, u.blocked, u.admin], [user, ["ko"], 2, "Star", false, false, false]);
    assert.ok(u.last_active);
    assert.equal((await find("admin@")).rows[0].id, admin);
    assert.equal((await find("admin@")).rows[0].admin, true);
    const page = await find("", 2, 2);
    assert.equal(page.total, 3);
    assert.equal(page.rows.length, 1);
  }));

test("an account can send 50 reports a day", () =>
  setup(52, async ({ id }) => {
    const user = await addUser(db, "learner@example.com");
    for (let i = 1; i <= 50; i++) await asUser(db, user, () => report(id[`word-${i}`]));
    await assert.rejects(asUser(db, user, () => report(id["word-51"])), { message: "That's a lot of reports for one day. Please try again tomorrow." });
    await db.exec("update word_reports set created_at = created_at - interval '1 day'");
    await asUser(db, user, () => report(id["word-51"]));
  }));
