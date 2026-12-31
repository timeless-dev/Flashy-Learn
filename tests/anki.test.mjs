import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { crc32, inflateRawSync } from "node:zlib";
import { ankiDeck } from "../src/lib/anki.ts";

const ko = { code: "ko", name: "Korean", tts_locale: "ko-KR" };
const food = { slug: "food", name: "Food & Drink" };
const card = (key, more = {}) => ({
  id: key, language_code: "ko", key, type: "word", term: key, romanization: null, pronunciation: null, ipa: null, meaning: `meaning of ${key}`, part_of_speech: null,
  example: null, example_marks: null, example_romanization: null, example_translation: null, mnemonic: null, notes: null, image_url: null, audio_url: null,
  level_slug: "topik-1", topic_slugs: ["food"], frequency: 1, ...more,
});

/** The files in a zip, read the way an unzipper does: from the index at the end. */
function unzip(buf) {
  const end = buf.length - 22;
  assert.equal(buf.readUInt32LE(end), 0x06054b50);
  const files = {};
  let at = buf.readUInt32LE(end + 16);
  for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
    assert.equal(buf.readUInt32LE(at), 0x02014b50);
    const [crc, packed, size, name, offset] = [buf.readUInt32LE(at + 16), buf.readUInt32LE(at + 20), buf.readUInt32LE(at + 24), buf.readUInt16LE(at + 28), buf.readUInt32LE(at + 42)];
    assert.equal(buf.readUInt32LE(offset), 0x04034b50);
    const start = offset + 30 + buf.readUInt16LE(offset + 26);
    const data = inflateRawSync(buf.subarray(start, start + packed));
    assert.equal(data.length, size);
    assert.equal(crc32(data), crc);
    files[buf.toString("utf8", at + 46, at + 46 + name)] = data;
    at += 46 + name;
  }
  return files;
}

/** Notes, decks and note types of an exported deck. */
function open(buf) {
  const files = unzip(buf);
  assert.deepEqual(Object.keys(files), ["collection.anki2", "media"]);
  assert.equal(files.media.toString(), "{}");
  const dir = mkdtempSync(join(tmpdir(), "anki-test-"));
  writeFileSync(join(dir, "c.anki2"), files["collection.anki2"]);
  const db = new DatabaseSync(join(dir, "c.anki2"));
  try {
    const col = db.prepare("select models, decks from col").get();
    const [type] = Object.values(JSON.parse(col.models));
    const names = type.flds.map((f) => f.name);
    const notes = db.prepare("select n.guid, n.tags, n.flds, n.mid, c.did, c.due from notes n join cards c on c.nid = n.id order by c.due").all();
    return { type, decks: JSON.parse(col.decks), notes: notes.map((n) => ({ ...n, ...Object.fromEntries(n.flds.split("\x1f").map((v, i) => [names[i], v])) })) };
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
}

test("a topic becomes a deck of its own, with its words in order", () => {
  const { type, decks, notes } = open(ankiDeck(ko, food, [card("bap", { topic_slugs: ["food", "home"] }), card("mul")]));
  assert.deepEqual(notes.map((n) => n.Word), ["bap", "mul"]);
  assert.equal(decks[notes[0].did].name, "Wordopus::Korean::Food & Drink");
  assert.equal(notes[0].tags, " wordopus::ko::food wordopus::ko::home wordopus::ko::topik-1 ");
  assert.equal(notes[0].mid, type.id);
  assert.match(type.tmpls[0].qfmt, /\{\{tts ko_KR:Say\}\}/);
});

test("exporting again, or another topic, gives a word the same identity", () => {
  const first = open(ankiDeck(ko, food, [card("bap")], 1_800_000_000_000));
  const again = open(ankiDeck(ko, food, [card("bap")], 1_900_000_000_000));
  const other = open(ankiDeck(ko, { slug: "home", name: "Home" }, [card("bap")]));
  assert.equal(first.notes[0].guid, again.notes[0].guid);
  assert.equal(first.notes[0].did, again.notes[0].did);
  assert.equal(first.notes[0].guid, other.notes[0].guid);
  assert.notEqual(first.notes[0].did, other.notes[0].did);
  assert.equal(first.type.id, other.type.id);
});

test("a note has what the flashcard shows, safe to put in a page", () => {
  const [n] = open(
    ankiDeck({ code: "ja", name: "Japanese", tts_locale: "ja-JP" }, food, [
      card("mizu", { term: "水", pronunciation: "みず", romanization: "mizu", meaning: "water <cold> & clear", example: "水を飲む。", example_marks: [[0, 1]], notes: "See お湯\u2063 (oyu)\u2064." }),
    ]),
  ).notes;
  assert.equal(n.Meaning, "water &lt;cold&gt; &amp; clear");
  assert.equal(n.Reading, "みず · mizu");
  assert.equal(n.Example, "<b>水</b>を飲む。");
  assert.equal(n.Notes, "See お湯 (oyu).");
  assert.equal(n.Say, "みず");
});

test("a topic without words is still a file Anki can open", () => {
  assert.deepEqual(open(ankiDeck(ko, food, [])).notes, []);
});
