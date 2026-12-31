import assert from "node:assert/strict";
import { test } from "node:test";
import { addUser, asGuest, asUser, migrate, one, openDb, rows, scratch } from "./db/helper.mjs";

const db = await openDb();
const PRIVATE = ["admins", "admin_log", "visitors", "visits", "word_reports", "feedback"];

test("every migration runs twice", async () => {
  await migrate(db);
  // The newest file is the one that has to win.
  assert.match(await one(db, "select pg_get_viewdef('public.card_view'::regclass)"), /hidden_cards/);
});

test("guests and learners are refused by every admin function", () =>
  scratch(db, async () => {
    const learner = await addUser(db, "learner@example.com");
    const fns = await rows(
      db,
      `select p.proname as name, p.oid::regprocedure::text as sig, has_function_privilege('anon', p.oid, 'execute') as guest,
              coalesce((select array_agg(format_type(t, null)) from unnest(p.proargtypes::oid[]) t), '{}') as args
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'admin\\_%'`,
    );
    assert.ok(fns.length >= 20, `found only ${fns.length} admin functions`);
    for (const f of fns) {
      assert.equal(f.guest, false, `a guest can call ${f.sig}`);
      const call = `select public.${f.name}(${f.args.map((t) => `null::${t}`).join(", ")})`;
      await assert.rejects(asUser(db, learner, () => db.query(call)), { code: "42501" }, `a learner can call ${f.sig}`);
    }
  }));

test("is_admin tells an admin from everyone else", () =>
  scratch(db, async () => {
    const admin = await addUser(db, "admin@example.com", { admin: true });
    const learner = await addUser(db, "learner@example.com");
    assert.equal(await asUser(db, admin, () => one(db, "select is_admin()")), true);
    assert.equal(await asUser(db, learner, () => one(db, "select is_admin()")), false);
    assert.equal(await asGuest(db, () => one(db, "select is_admin()")), false);
  }));

test("browser roles cannot read or write admin tables", () =>
  scratch(db, async () => {
    const admin = await addUser(db, "admin@example.com", { admin: true });
    for (const t of PRIVATE)
      for (const sql of [`select * from ${t}`, `delete from ${t}`]) {
        await assert.rejects(asGuest(db, () => db.query(sql)), { code: "42501" }, `guest: ${sql}`);
        await assert.rejects(asUser(db, admin, () => db.query(sql)), { code: "42501" }, `signed in: ${sql}`);
      }
    for (const t of ["hidden_cards", "hidden_topics"]) {
      assert.deepEqual(await asGuest(db, () => rows(db, `select * from ${t}`)), []);
      await assert.rejects(asUser(db, admin, () => db.query(`delete from ${t}`)), { code: "42501" });
    }
  }));

test("a learner cannot add themselves to admins", () =>
  scratch(db, async () => {
    const learner = await addUser(db, "learner@example.com");
    await assert.rejects(asUser(db, learner, () => db.query("insert into admins (user_id) values ($1)", [learner])), { code: "42501" });
  }));

test("internal functions are closed to browser roles", async () => {
  const open = await rows(
    db,
    `select p.oid::regprocedure::text as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
       and p.proname in ('admin_check', 'admin_note', 'audience_totals', 'clean_nickname', 'ranked_unlock', 'ranked_build', 'ranked_standings')`,
  );
  assert.deepEqual(open, []);
});
