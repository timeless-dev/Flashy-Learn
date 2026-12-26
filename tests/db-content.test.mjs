import assert from "node:assert/strict";
import { test } from "node:test";
import { addContent, addUser, asGuest, asUser, learn, one, openDb, rows, scratch } from "./db/helper.mjs";

const db = await openDb();

const setup = (n, fn) =>
  scratch(db, async () => {
    const id = await addContent(db, n);
    const admin = await addUser(db, "admin@example.com", { admin: true });
    await fn({ id, admin, call: (sql, args) => asUser(db, admin, () => one(db, sql, args)) });
  });

const WORD = { type: "word", term: "사과", meaning: "apple", level_slug: "topik-1", topic_slugs: ["food"] };

test("a hidden word leaves the views, the counts and new cards, and keeps its progress", () =>
  setup(3, async ({ id, call }) => {
    const learner = await addUser(db, "learner@example.com");
    await learn(db, learner, [id["word-1"]]);
    await call("select admin_set_word_hidden($1, true)", [id["word-1"]]);
    await asGuest(db, async () => {
      assert.equal(await one(db, "select count(*)::int from card_view where language_code = 'ko'"), 2);
      assert.equal(await one(db, "select card_count from topic_view where slug = 'food'"), 2);
      assert.equal(await one(db, "select card_count from level_view where slug = 'topik-1'"), 2);
      for (const fn of ["get_new_cards", "get_random_cards"])
        assert.deepEqual((await rows(db, `select key from ${fn}('ko')`)).map((r) => r.key).sort(), ["word-2", "word-3"]);
    });
    assert.equal(await one(db, "select count(*)::int from user_cards where card_id = $1", [id["word-1"]]), 1);
    await call("select admin_set_word_hidden($1, false)", [id["word-1"]]);
    assert.equal(await one(db, "select count(*)::int from card_view where language_code = 'ko'"), 3);
  }));

test("a hidden topic leaves the topic list and its words' topics; the words stay", () =>
  setup(2, async ({ call }) => {
    await call("select admin_set_topic_hidden((select id from topics where slug = 'food'), true)");
    assert.deepEqual((await rows(db, "select slug from topic_view")).map((r) => r.slug), ["home"]);
    assert.deepEqual((await rows(db, "select topic_slugs from card_view")).map((r) => r.topic_slugs), [[], []]);
    await call("select admin_set_topic_hidden((select id from topics where slug = 'food'), false)");
    assert.equal(await one(db, "select card_count from topic_view where slug = 'food'"), 2);
  }));

test("new ranked exams skip hidden words", () =>
  setup(11, async ({ id, call }) => {
    const learner = await addUser(db, "learner@example.com");
    await learn(db, learner, Object.values(id));
    await call("select admin_set_word_hidden($1, true)", [id["word-1"]]);
    await call("select admin_set_word_hidden($1, true)", [id["word-2"]]);
    const status = await asUser(db, learner, () => one(db, "select ranked_status('ko')"));
    assert.equal(status.exams.length, 0);
    assert.equal(status.waiting, 9);
    await call("select admin_set_word_hidden($1, false)", [id["word-2"]]);
    const later = await asUser(db, learner, () => one(db, "select ranked_status('ko')"));
    assert.equal(later.exams.length, 1);
    assert.equal(await one(db, "select count(*)::int from ranked_words where card_id = $1", [id["word-1"]]), 0);
  }));

test("an unlocked exam keeps its hidden words, which are never wrong options", () =>
  setup(20, async ({ id, call }) => {
    const learner = await addUser(db, "learner@example.com");
    await learn(db, learner, Array.from({ length: 10 }, (_, i) => id[`word-${i + 1}`]));
    await asUser(db, learner, () => one(db, "select ranked_status('ko')"));
    const gone = ["1", "2", "11", "12", "13", "14", "15", "16"]; // two of the exam's own words, six others
    for (const n of gone) await call("select admin_set_word_hidden($1, true)", [id[`word-${n}`]]);
    const set = await one(db, "select id from ranked_sets");
    for (let run = 0; run < 10; run++) {
      const questions = await one(db, "select ranked_build($1, 'ko', true)", [set]);
      assert.equal(questions.length, 10);
      for (const q of questions) {
        assert.equal(q.options.length, 4);
        q.options.forEach((o, i) => i === q.answer || assert.ok(!gone.includes(o.replace(/\D/g, "")), `${o} is hidden but offered`));
      }
    }
  }));

test("saving a word updates its topics, level and learners' copies, and logs before and after", () =>
  setup(1, async ({ id, admin, call }) => {
    const learner = await addUser(db, "learner@example.com");
    await learn(db, learner, [id["word-1"]]);
    const before = await call("select admin_word($1)", [id["word-1"]]);
    assert.equal(before.term, "term1");
    assert.deepEqual(before.topic_slugs, ["food"]);
    const saved = { ...WORD, level_slug: "topik-2", topic_slugs: ["home"], notes: "  " };
    assert.equal(await call("select admin_save_word($1, $2, $3)", [id["word-1"], saved, before.updated_at]), id["word-1"]);

    const after = await call("select admin_word($1)", [id["word-1"]]);
    assert.equal(after.term, "사과");
    assert.equal(after.level_slug, "topik-2");
    assert.deepEqual(after.topic_slugs, ["home"]);
    assert.equal(after.notes, null);
    const [copy] = await rows(db, "select level_slug, topic_slugs from user_cards");
    assert.deepEqual(copy, { level_slug: "topik-2", topic_slugs: ["home"] });
    const [log] = await rows(db, "select * from admin_log");
    assert.equal(log.admin_id, admin);
    assert.equal(log.before.term, "term1");
    assert.equal(log.after.term, "사과");
    assert.equal(log.label, "사과");
  }));

test("saving over someone else's change is refused", () =>
  setup(1, async ({ id, call }) => {
    const { updated_at } = await call("select admin_word($1)", [id["word-1"]]);
    await call("select admin_save_word($1, $2, $3)", [id["word-1"], WORD, updated_at]);
    await assert.rejects(call("select admin_save_word($1, $2, $3)", [id["word-1"], { ...WORD, meaning: "pear" }, updated_at]), {
      message: "This word changed since you opened it.",
    });
    await assert.rejects(call("select admin_save_word($1, $2, null)", [id["word-1"], WORD]), { message: "This word changed since you opened it." });
    assert.equal(await one(db, "select meaning from cards"), "apple");
  }));

test("a new word gets its own key and appears on the site", () =>
  setup(0, async ({ call }) => {
    const id = await call("select admin_save_word(null, $1, null)", [{ ...WORD, language_code: "ko" }]);
    const [card] = await rows(db, "select id, key, term, topic_slugs from card_view");
    assert.equal(card.id, id);
    assert.match(card.key, /^panel-[0-9a-f]{8}$/);
    assert.deepEqual(card.topic_slugs, ["food"]);
  }));

test("a word needs a term, a meaning, and a level and topics that exist", () =>
  setup(0, async ({ call }) => {
    const save = (patch) => call("select admin_save_word(null, $1, null)", [{ ...WORD, language_code: "ko", ...patch }]);
    await assert.rejects(save({ term: " " }), /word and a meaning/);
    await assert.rejects(save({ meaning: null }), /word and a meaning/);
    await assert.rejects(save({ level_slug: "nope" }), /level/);
    await assert.rejects(save({ topic_slugs: ["food", "nope"] }), /category/);
    await assert.rejects(save({ language_code: "xx" }), /language/);
  }));

test("words can be searched and filtered, with % and _ as plain characters", () =>
  setup(12, async ({ id, call }) => {
    await db.exec("update cards set meaning = '100% sure' where key = 'word-3'");
    await call("select admin_set_word_hidden($1, true)", [id["word-4"]]);
    const find = (search, topic = null, level = null, hidden = null, limit = 50, offset = 0) =>
      call("select admin_words('ko', $1, $2, $3, $4, $5, $6)", [search, topic, level, hidden, limit, offset]);
    assert.equal((await find(null)).total, 12);
    assert.deepEqual((await find("%")).rows.map((r) => r.meaning), ["100% sure"]);
    assert.equal((await find("_")).total, 0);
    assert.equal((await find("TERM1")).total, 4); // 1, 10, 11, 12
    assert.equal((await find(null, "home")).total, 0);
    assert.equal((await find(null, "food", "topik-1")).total, 12);
    assert.deepEqual((await find(null, null, null, true)).rows.map((r) => r.id), [id["word-4"]]);
    const page = await find(null, null, null, null, 5, 10);
    assert.equal(page.total, 12);
    assert.equal(page.rows.length, 2);
  }));

test("the same word is found in its own language only", () =>
  setup(1, async ({ id, call }) => {
    assert.deepEqual(await call("select admin_same_term('ko', ' term1 ', null)"), [{ id: id["word-1"], meaning: "meaning1" }]);
    assert.deepEqual(await call("select admin_same_term('ko', 'term1', $1)", [id["word-1"]]), []);
    assert.deepEqual(await call("select admin_same_term('ja', 'term1', null)"), []);
  }));

test("saving a topic somebody else changed meanwhile is refused", () =>
  setup(1, async ({ call }) => {
    const first = { name: "Café", native_name: null, description: null, icon: "☕", color: "amber" };
    const id = await call("select admin_save_topic(null, 'ko', $1)", [first]);
    const theirs = { ...first, name: "Coffee" };
    await call("select admin_save_topic($1, 'ko', $2)", [id, { ...theirs, before: first }]);
    await assert.rejects(call("select admin_save_topic($1, 'ko', $2)", [id, { ...first, icon: "🍵", before: first }]), /category changed since you opened/);
    const saved = (await call("select admin_topics('ko')")).topics.find((t) => t.id === id);
    assert.deepEqual([saved.name, saved.icon], ["Coffee", "☕"]);
    await call("select admin_save_topic($1, 'ko', $2)", [id, { ...theirs, icon: "🍵", before: theirs }]);
  }));

test("topics can be added, edited and reordered; levels can be renamed", () =>
  setup(1, async ({ call }) => {
    const topic = { name: "At the Café!", native_name: "카페", description: "", icon: "☕", color: "amber" };
    const id = await call("select admin_save_topic(null, 'ko', $1)", [topic]);
    const twin = await call("select admin_save_topic(null, 'ko', $1)", [topic]);
    let list = await call("select admin_topics('ko')");
    assert.deepEqual(list.topics.map((t) => t.slug), ["food", "home", "at-the-cafe", "at-the-cafe-2"]);
    assert.deepEqual(list.levels.map((l) => l.name), ["Level 1", "Level 2"]);
    assert.equal(list.topics[0].words, 1);

    await call("select admin_save_topic($1, 'ko', $2)", [id, { ...topic, name: "Coffee" }]);
    const ids = list.topics.map((t) => t.id).reverse();
    await call("select admin_order_topics('ko', $1)", [ids]);
    list = await call("select admin_topics('ko')");
    assert.deepEqual(list.topics.map((t) => t.id), ids);
    assert.equal(list.topics.find((t) => t.id === id).name, "Coffee");
    assert.equal(list.topics.find((t) => t.id === id).slug, "at-the-cafe"); // addresses don't change
    assert.equal(list.topics.find((t) => t.id === twin).name, "At the Café!");

    await assert.rejects(call("select admin_save_topic(null, 'ko', $1)", [{ name: " " }]), /name/);
    await assert.rejects(call("select admin_order_topics('ko', $1)", [ids.slice(1)]), /changed since you opened/);
    await call("select admin_save_level($1, 'Beginner', 'Start here')", [list.levels[0].id]);
    assert.equal(await one(db, "select name from level_view where slug = 'topik-1'"), "Beginner");
  }));

// Before Postgres has statistics (right after a first seed), a join on hidden topics
// made it read every topic for each word: topic pages took 40 times longer.
test("reading a word doesn't read every topic", () =>
  setup(8000, async () => {
    await db.exec("insert into topics (language_code, slug, name, sort_order) select 'ja', 'other-' || i, 'Other', i from generate_series(1, 600) i");
    const [{ Plan }] = await one(db, "explain (analyze, buffers, format json) select topic_slugs from card_view where key = 'word-7'");
    assert.equal(Plan["Actual Rows"], 1);
    assert.ok(Plan["Shared Hit Blocks"] < 500, `${Plan["Shared Hit Blocks"]} pages read for one word`);
  }));
