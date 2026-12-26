// A throwaway Postgres in memory with just enough of Supabase around it to run the
// real migrations and call the functions the way a guest, a learner or an admin would.
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = resolve(import.meta.dirname, "../../supabase/migrations");

// Supabase hands new tables and functions to the browser roles by default, so the
// stand-in does too: a missing "revoke" has to show up here.
export const SUPABASE = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}',
    created_at timestamptz default now(), last_sign_in_at timestamptz, banned_until timestamptz
  );
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export async function migrate(db) {
  for (const file of readdirSync(MIGRATIONS).sort()) {
    try {
      await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
    } catch (e) {
      throw new Error(`${file}: ${e.message}`);
    }
  }
}

export async function openDb() {
  const db = new PGlite();
  await db.exec(SUPABASE);
  await migrate(db);
  return db;
}

/** Runs `fn` and undoes everything it did. */
export async function scratch(db, fn) {
  await db.exec("begin");
  try {
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

async function as(db, role, id, fn) {
  await db.exec("savepoint caller");
  await db.query("select set_config('request.jwt.claim.sub', $1, true)", [id ?? ""]);
  await db.exec(`set local role ${role}`);
  try {
    const out = await fn();
    await db.exec("reset role; select set_config('request.jwt.claim.sub', '', true); release savepoint caller");
    return out;
  } catch (e) {
    await db.exec("rollback to savepoint caller; release savepoint caller");
    throw e;
  }
}

export const asUser = (db, id, fn) => as(db, "authenticated", id, fn);
export const asGuest = (db, fn) => as(db, "anon", null, fn);

export const rows = async (db, sql, args = []) => (await db.query(sql, args)).rows;
/** The first column of the first row. */
export const one = async (db, sql, args = []) => Object.values((await db.query(sql, args)).rows[0] ?? {})[0];

export async function addUser(db, email, { admin = false, created = "2026-01-01" } = {}) {
  const id = await one(db, "insert into auth.users (email, created_at) values ($1, $2) returning id", [email, created]);
  if (admin) await db.query("insert into public.admins (user_id) values ($1)", [id]);
  return id;
}

/** Korean with one level, two topics and `n` words: word-1 … word-n, all in "food". */
export async function addContent(db, n = 3) {
  await db.exec(`
    insert into languages (code, name, native_name, is_active) values ('ko', 'Korean', '한국어', true), ('ja', 'Japanese', '日本語', true);
    insert into levels (language_code, slug, name, sort_order) values ('ko', 'topik-1', 'Level 1', 1), ('ko', 'topik-2', 'Level 2', 2);
    insert into topics (language_code, slug, name, sort_order) values ('ko', 'food', 'Food', 1), ('ko', 'home', 'Home', 2);
    insert into cards (language_code, key, term, meaning, level_id, frequency, updated_at)
      select 'ko', 'word-' || i, 'term' || i, 'meaning' || i, (select id from levels where slug = 'topik-1'), i, '2026-01-01' from generate_series(1, ${n}) i;
    insert into card_topics (card_id, topic_id) select c.id, t.id from cards c, topics t where t.slug = 'food';
  `);
  return Object.fromEntries((await rows(db, "select key, id from cards")).map((r) => [r.key, r.id]));
}

export async function learn(db, user, cards, { state = 2 } = {}) {
  for (const id of cards)
    await db.query(
      `insert into user_cards (user_id, card_id, language_code, due, state, level_slug, topic_slugs, last_review, fsrs)
       values ($1, $2, 'ko', now(), $3, 'topik-1', '{food}', now(), '{}')`,
      [user, id, state],
    );
}
