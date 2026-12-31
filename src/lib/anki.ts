// A topic as an Anki deck (.apkg): a zip with a SQLite file in the layout every version of Anki can open.
// The ids are worked out from what they stand for, so importing a topic again updates it instead of doubling it,
// and a word that is in two topics is one note, tagged with both.

import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { crc32, deflateRawSync } from "node:zlib";
import { clozeParts } from "./example.ts";
import { showReadings } from "./readings.ts";
import { spokenTerm } from "./study-text.ts";
import type { Card, Language, Topic } from "./types";

type DeckLanguage = Pick<Language, "code" | "name" | "tts_locale">;
type DeckTopic = Pick<Topic, "slug" | "name">;

const FIELDS = ["Word", "Meaning", "Reading", "Part of speech", "Example", "Example reading", "Example meaning", "Tip", "Notes", "Say"] as const;

const sha1 = (text: string) => createHash("sha1").update(text).digest("hex");
/** The same number for the same name, small enough for JavaScript to hold exactly. */
const idFor = (name: string) => parseInt(sha1(name).slice(0, 12), 16);

const html = (text: string | null | undefined) => (text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");

function fieldsOf(c: Card, lang: string): Record<(typeof FIELDS)[number], string> {
  const example = c.example && c.example_marks ? clozeParts(c.example, c.example_marks).map((p) => (p.blank ? `<b>${html(p.text)}</b>` : html(p.text))).join("") : html(c.example);
  return {
    Word: html(c.term),
    Meaning: html(c.meaning),
    // Only Korean and Japanese keep a reading a learner should see in `pronunciation` (see readingOf in card-bits.tsx).
    Reading: html([lang === "ko" || lang === "ja" ? c.pronunciation : null, c.romanization].filter(Boolean).join(" · ")),
    "Part of speech": html(c.part_of_speech),
    Example: example,
    "Example reading": html(c.example_romanization),
    "Example meaning": html(c.example_translation),
    Tip: html(showReadings(c.mnemonic ?? "", true)),
    Notes: html(showReadings(c.notes ?? "", true)),
    Say: html(spokenTerm(c, lang)),
  };
}

const CSS = `.card { font-family: system-ui, sans-serif; font-size: 18px; line-height: 1.4; text-align: center; color: #1c1210; background: #fbf1d0; }
.word { font-size: 44px; font-weight: 800; }
.meaning { font-size: 26px; font-weight: 700; }
.reading, .pos, .small { opacity: .75; }
.example { margin-top: 20px; font-size: 22px; }
.extra { margin: 18px auto 0; max-width: 34em; text-align: left; }
.nightMode.card { color: #fbf1d0; background: #1c1210; }`;

const block = (field: string, cls: string, attrs = "") => `{{#${field}}}<div class="${cls}"${attrs}>{{${field}}}</div>{{/${field}}}`;

/** What the cards look like. Anki reads the word and its example aloud with the device's own voice. */
function noteType(l: DeckLanguage, mod: number) {
  const voice = `tts ${l.tts_locale.replace("-", "_")}`;
  const lang = ` lang="${l.code}"`;
  return {
    id: idFor(`wordopus:type:${l.code}`),
    name: `Wordopus ${l.name}`,
    type: 0,
    mod,
    usn: -1,
    sortf: 0,
    did: null,
    tags: [],
    vers: [],
    css: CSS,
    latexPre: "\\documentclass[12pt]{article}\n\\begin{document}\n",
    latexPost: "\\end{document}",
    req: [[0, "any", [0]]],
    flds: FIELDS.map((name, ord) => ({ name, ord, font: "Arial", size: 20, rtl: false, sticky: false, media: [] })),
    tmpls: [
      {
        name: "Word to meaning",
        ord: 0,
        did: null,
        bqfmt: "",
        bafmt: "",
        qfmt: `<div class="word"${lang}>{{Word}}</div>\n{{${voice}:Say}}`,
        afmt: [
          `{{FrontSide}}\n<hr id="answer">`,
          `<div class="meaning">{{Meaning}}</div>`,
          block("Reading", "reading"),
          block("Part of speech", "pos"),
          block("Example", "example", lang),
          `{{#Example}}{{${voice}:Example}}{{/Example}}`,
          block("Example reading", "small"),
          block("Example meaning", "small"),
          block("Tip", "extra"),
          block("Notes", "extra"),
        ].join("\n"),
      },
    ],
  };
}

const deckEntry = (id: number, name: string, mod: number) => ({
  id, name, mod, usn: -1, desc: "", dyn: 0, conf: 1, collapsed: false, extendNew: 0, extendRev: 50,
  newToday: [0, 0], revToday: [0, 0], lrnToday: [0, 0], timeToday: [0, 0],
});

const DECK_OPTIONS = {
  id: 1, name: "Default", mod: 0, usn: 0, maxTaken: 60, autoplay: true, timer: 0, replayq: true,
  new: { bury: true, delays: [1, 10], initialFactor: 2500, ints: [1, 4, 7], order: 1, perDay: 20, separate: true },
  rev: { bury: true, ease4: 1.3, fuzz: 0.05, ivlFct: 1, maxIvl: 36500, minSpace: 1, perDay: 200 },
  lapse: { delays: [10], leechAction: 0, leechFails: 8, minInt: 1, mult: 0 },
};

const SCHEMA = `
create table col (id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null,
  usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null);
create table notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null,
  flds text not null, sfld integer not null, csum integer not null, flags integer not null, data text not null);
create table cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null,
  type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null,
  lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null);
create table revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null, lastIvl integer not null,
  factor integer not null, time integer not null, type integer not null);
create table graves (usn integer not null, oid integer not null, type integer not null);
create index ix_notes_usn on notes (usn); create index ix_cards_usn on cards (usn); create index ix_revlog_usn on revlog (usn);
create index ix_cards_nid on cards (nid); create index ix_cards_sched on cards (did, queue, due); create index ix_revlog_cid on revlog (cid);
create index ix_notes_csum on notes (csum);`;

function writeCollection(file: string, language: DeckLanguage, topic: DeckTopic, cards: Card[], now: number) {
  const seconds = Math.floor(now / 1000);
  const type = noteType(language, seconds);
  const deck = idFor(`wordopus:deck:${language.code}:${topic.slug}`);
  // "::" is how Anki writes a deck inside a deck.
  const name = ["Wordopus", language.name, topic.name].map((part) => part.replaceAll("::", ":")).join("::");
  const db = new DatabaseSync(file);
  try {
    db.exec(`pragma journal_mode = off; pragma synchronous = off; begin; ${SCHEMA}`);
    db.prepare("insert into col values (1, ?, ?, ?, 11, 0, 0, 0, ?, ?, ?, ?, '{}')").run(
      seconds,
      now,
      now,
      JSON.stringify({ activeDecks: [1], curDeck: 1, newSpread: 0, collapseTime: 1200, timeLim: 0, estTimes: true, dueCounts: true, curModel: null, nextPos: 1, sortType: "noteFld", sortBackwards: false, addToCur: true }),
      JSON.stringify({ [type.id]: type }),
      JSON.stringify({ 1: deckEntry(1, "Default", seconds), [deck]: deckEntry(deck, name, seconds) }),
      JSON.stringify({ 1: DECK_OPTIONS }),
    );
    const note = db.prepare("insert into notes values (?, ?, ?, ?, -1, ?, ?, ?, ?, 0, '')");
    const card = db.prepare("insert into cards values (?, ?, ?, 0, ?, -1, 0, 0, ?, 0, 0, 0, 0, 0, 0, 0, 0, '')");
    cards.forEach((c, i) => {
      const fields = fieldsOf(c, language.code);
      const tags = [...c.topic_slugs, ...(c.level_slug ? [c.level_slug] : [])].map((t) => `wordopus::${language.code}::${t}`);
      const id = now + i;
      note.run(id, `wordopus:${language.code}:${c.key}`, type.id, seconds, ` ${tags.join(" ")} `, FIELDS.map((f) => fields[f]).join("\x1f"), c.term, parseInt(sha1(c.term).slice(0, 8), 16));
      card.run(id, id, deck, seconds, i + 1);
    });
    db.exec("commit");
  } finally {
    db.close();
  }
}

/** A zip file of a few small files. */
function zip(files: [name: string, data: Buffer][]): Buffer {
  const parts: Buffer[] = [];
  const index: Buffer[] = [];
  let at = 0;
  for (const [name, data] of files) {
    const packed = deflateRawSync(data);
    const about = Buffer.alloc(26); // what the entry and the index at the end both say
    about.writeUInt16LE(20, 0);
    about.writeUInt16LE(8, 4); // deflate
    about.writeUInt16LE(0x21, 8); // 1 January 1980: the date doesn't matter
    about.writeUInt32LE(crc32(data), 10);
    about.writeUInt32LE(packed.length, 14);
    about.writeUInt32LE(data.length, 18);
    about.writeUInt16LE(name.length, 22);
    const where = Buffer.alloc(14);
    where.writeUInt32LE(at, 10);
    index.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), about, where, Buffer.from(name));
    const entry = [Buffer.from([0x50, 0x4b, 3, 4]), about, Buffer.from(name), packed];
    parts.push(...entry);
    at += entry.reduce((n, b) => n + b.length, 0);
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(index.reduce((n, b) => n + b.length, 0), 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...index, end]);
}

export function ankiDeck(language: DeckLanguage, topic: DeckTopic, cards: Card[], now = Date.now()): Buffer {
  const dir = mkdtempSync(join(tmpdir(), "wordopus-anki-"));
  try {
    const file = join(dir, "collection.anki2");
    writeCollection(file, language, topic, cards, now);
    return zip([
      ["collection.anki2", readFileSync(file)],
      ["media", Buffer.from("{}")],
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
