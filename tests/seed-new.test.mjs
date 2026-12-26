import assert from "node:assert/strict";
import { test } from "node:test";
import { addWords, onlyNew } from "../scripts/content-lib.mjs";
import { addContent, openDb, rows } from "./db/helper.mjs";

test("a reload only adds rows that aren't there yet", () => {
  const rows = [{ key: "a", term: "file version" }, { key: "b" }];
  assert.deepEqual(onlyNew(rows, new Set(["a", "z"]), "key"), [{ key: "b" }]);
  assert.deepEqual(onlyNew([{ slug: "food" }], new Set(), "slug"), [{ slug: "food" }]);
});

test("words whose categories failed to save are completed by the next run", async () => {
  const db = await openDb();
  await addContent(db, 0);
  const topicId = new Map((await rows(db, "select id, slug from topics")).map((t) => [t.slug, t.id]));
  const card = (key) => ({ language_code: "ko", key, term: key, meaning: key });
  let offline = true;
  const store = {
    insert: async (list) => rows(db, "insert into cards (language_code, key, term, meaning, updated_at) select language_code, key, term, meaning, updated_at from jsonb_to_recordset($1::jsonb) as x(language_code text, key text, term text, meaning text, updated_at timestamptz) returning id, key", [JSON.stringify(list)]),
    link: async (links) => {
      if (offline) throw new Error("connection lost");
      for (const l of links) await db.query("insert into card_topics (card_id, topic_id) values ($1, $2) on conflict do nothing", [l.card_id, l.topic_id]);
    },
    finish: async (ids) => void (await db.query("update cards set updated_at = now() where id = any($1)", [ids])),
  };
  const run = async () => {
    const existing = await rows(db, "select id, key, updated_at from cards");
    const fresh = onlyNew([card("a"), card("b")], new Set(existing.map((c) => c.key)), "key");
    return addWords(store, { existing, fresh, topicsOf: new Map([["a", ["food"]], ["b", ["food", "home"]]]), topicId });
  };
  const topics = () => rows(db, "select key, topic_slugs from card_view order by key");

  await assert.rejects(run(), /connection lost/);
  assert.deepEqual(await topics(), [{ key: "a", topic_slugs: [] }, { key: "b", topic_slugs: [] }]);
  offline = false;
  assert.equal(await run(), 2);
  assert.deepEqual(await topics(), [{ key: "a", topic_slugs: ["food"] }, { key: "b", topic_slugs: ["food", "home"] }]);

  // An admin takes a word out of every category: a later run leaves that alone.
  await db.query("delete from card_topics where card_id = (select id from cards where key = 'a')");
  assert.equal(await run(), 0);
  assert.deepEqual((await topics())[0], { key: "a", topic_slugs: [] });
});
