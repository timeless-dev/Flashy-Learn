import assert from "node:assert/strict";
import { test } from "node:test";
import { addUser, asGuest, asUser, one, openDb, rows, scratch } from "./db/helper.mjs";

const db = await openDb();
const send = (message, page = "/ko") => db.query("select send_feedback($1, $2)", [message, page]);

const setup = (fn) =>
  scratch(db, async () => {
    const admin = await addUser(db, "admin@example.com", { admin: true });
    await fn({ admin, call: (sql, args) => asUser(db, admin, () => one(db, sql, args)) });
  });

test("an admin sees feedback from guests and accounts, newest first", () =>
  setup(async ({ call }) => {
    const user = await addUser(db, "learner@example.com");
    await asGuest(db, () => send("  I love the octopus.\n"));
    await asUser(db, user, () => send("More games, please.", "/ko/games"));
    const inbox = await call("select admin_feedback('open')");
    assert.deepEqual(inbox.map((f) => [f.message, f.page, f.email]), [["More games, please.", "/ko/games", "learner@example.com"], ["I love the octopus.", "/ko", null]]);
    assert.deepEqual(await call("select admin_feedback('done')"), []);
  }));

test("feedback can be marked as done and opened again, and the log says so", () =>
  setup(async ({ admin, call }) => {
    await asGuest(db, () => send("Typo on the home page"));
    const [{ id }] = await call("select admin_feedback('open')");
    const settle = (status) => call("select admin_settle_feedback($1, $2)", [id, status]);
    await settle("done");
    await settle("done");
    assert.deepEqual(await call("select admin_feedback('open')"), []);
    assert.equal((await call("select admin_feedback('done')")).length, 1);
    assert.equal(await one(db, "select settled_by from feedback"), admin);
    await settle("open");
    assert.equal((await call("select admin_feedback('open')")).length, 1);
    assert.deepEqual(await rows(db, "select action, label from admin_log order by id"), [
      { action: "feedback.done", label: "Typo on the home page" },
      { action: "feedback.open", label: "Typo on the home page" },
    ]);
    await assert.rejects(settle("gone"), /open or done/);
  }));

test("a message has 1 to 2000 characters", () =>
  setup(async () => {
    await assert.rejects(asGuest(db, () => send(" \n ")), /Write a message/);
    await assert.rejects(asGuest(db, () => send(null)), /Write a message/);
    await assert.rejects(asGuest(db, () => send("x".repeat(2001))), /2000 characters/);
    await asGuest(db, () => send("é".repeat(2000)));
  }));

test("only an address on this site is kept as the page", () =>
  setup(async () => {
    for (const page of ["javascript:alert(1)", "//evil.example", "/\\evil.example", "https://evil.example", null]) await asGuest(db, () => send("Hi", page));
    assert.equal(await one(db, "select count(page)::int from feedback"), 0);
    await asGuest(db, () => send("Hi", "/"));
    await asGuest(db, () => send("Hi", `/${"x".repeat(500)}`));
    assert.deepEqual((await rows(db, "select char_length(page) as n from feedback where page is not null order by id")).map((r) => r.n), [1, 200]);
  }));

test("guests share 200 messages a day and an account has 20", () =>
  setup(async () => {
    await db.exec("insert into feedback (message) select 'Hi' from generate_series(1, 199)");
    await asGuest(db, () => send("The last one"));
    await assert.rejects(asGuest(db, () => send("One too many")), /tomorrow/);
    const user = await addUser(db, "learner@example.com");
    for (let i = 0; i < 20; i++) await asUser(db, user, () => send("Hi"));
    await assert.rejects(asUser(db, user, () => send("Hi")), /tomorrow/);
    await db.exec("update feedback set created_at = created_at - interval '1 day'");
    await asUser(db, user, () => send("Hi"));
    await asGuest(db, () => send("Hi"));
  }));
