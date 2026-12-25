#!/usr/bin/env node
// Seeds Supabase from the JSON files in /content.
//
//   npm run seed            → all languages that have a content/<lang> folder
//   npm run seed -- ko      → only Korean
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)
// in .env.local. Safe to re-run: rows are upserted by their slug / key.
// Media: put files in content/<lang>/media/ and reference them from a card with
// "image": "bibimbap.jpg" or "audio": "bibimbap.mp3" — they are uploaded to the
// public "media" bucket as <lang>/<file>.

import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { CONTENT, ROOT, languageFolders, loadLanguage, readJson, summary, validate } from "./content-lib.mjs";

for (const f of [".env.local", ".env"]) {
  const p = join(ROOT, f);
  if (existsSync(p)) process.loadEnvFile(p);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing the project URL (NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL) and/or the secret key (SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY) in .env.local");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const languages = readJson(join(CONTENT, "languages.json"));
const requested = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const langs = requested.length ? requested : languageFolders();

const CONTENT_TYPES = { ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav", ".webm": "audio/webm",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml" };

function must(res, what) {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

const chunk = (arr, n = 500) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
const nul = (v) => (v === undefined || v === "" ? null : v);

// Create the public "media" bucket the first time a file needs it.
let bucketReady = null;
function ensureBucket() {
  bucketReady ??= (async () => {
    const { data } = await db.storage.getBucket("media");
    if (data) {
      if (!data.public) must(await db.storage.updateBucket("media", { public: true }), "make media bucket public");
      return;
    }
    must(await db.storage.createBucket("media", { public: true }), "create media bucket");
    console.log("  ✓ created public storage bucket \"media\"");
  })();
  return bucketReady;
}

async function uploadMedia(lang, value) {
  if (!value) return null;
  if (/^https?:\/\//.test(value)) return value;
  const file = join(CONTENT, lang, "media", value);
  if (!existsSync(file)) {
    console.warn(`  ! media file not found: content/${lang}/media/${value}`);
    return null;
  }
  await ensureBucket();
  const path = `${lang}/${value}`;
  must(
    await db.storage.from("media").upload(path, readFileSync(file), {
      upsert: true,
      contentType: CONTENT_TYPES[extname(value).toLowerCase()] ?? "application/octet-stream",
    }),
    `upload ${path}`,
  );
  return path;
}

async function seedLanguage(lang) {
  const b = loadLanguage(lang);
  const errors = validate(b, languages);
  if (errors.length) throw new Error(`content errors:\n${errors.join("\n")}`);
  console.log(`\n■ ${lang}`, summary(b));

  // Exams
  const exams = must(
    await db.from("exams").upsert(
      b.exams.map((e) => ({ language_code: lang, slug: e.slug, name: e.name, full_name: nul(e.full_name), description: nul(e.description) })),
      { onConflict: "language_code,slug" },
    ).select("id, slug"),
    "exams",
  ) ?? [];
  const examId = new Map(exams.map((e) => [e.slug, e.id]));

  // Levels
  const levels = must(
    await db.from("levels").upsert(
      b.levels.map((l, i) => ({
        language_code: lang, slug: l.slug, exam_id: examId.get(l.exam) ?? null, tier: nul(l.tier), name: l.name,
        cefr: nul(l.cefr), description: nul(l.description), target_words: nul(l.target_words), sort_order: l.sort_order ?? i,
      })),
      { onConflict: "language_code,slug" },
    ).select("id, slug"),
    "levels",
  ) ?? [];
  const levelId = new Map(levels.map((l) => [l.slug, l.id]));

  // Topics
  const topics = must(
    await db.from("topics").upsert(
      b.topics.map((t, i) => ({
        language_code: lang, slug: t.slug, name: t.name, native_name: nul(t.native_name), description: nul(t.description),
        icon: nul(t.icon), color: nul(t.color), sort_order: t.sort_order ?? i,
      })),
      { onConflict: "language_code,slug" },
    ).select("id, slug"),
    "topics",
  ) ?? [];
  const topicId = new Map(topics.map((t) => [t.slug, t.id]));
  console.log(`  ✓ ${exams.length} exams, ${levels.length} levels, ${topics.length} topics`);

  // Cards
  const cardRows = [];
  for (const c of b.cards) {
    cardRows.push({
      language_code: lang, key: c.key, type: c.type ?? "word", term: c.term, romanization: nul(c.romanization),
      pronunciation: nul(c.pronunciation), ipa: nul(c.ipa), meaning: c.meaning, part_of_speech: nul(c.part_of_speech),
      example: nul(c.example), example_romanization: nul(c.example_romanization), example_translation: nul(c.example_translation),
      mnemonic: nul(c.mnemonic), notes: nul(c.notes), level_id: c.level ? levelId.get(c.level) ?? null : null,
      frequency: nul(c.frequency), image_path: await uploadMedia(lang, c.image), audio_path: await uploadMedia(lang, c.audio),
      updated_at: new Date().toISOString(),
    });
  }
  const cardId = new Map();
  for (const part of chunk(cardRows)) {
    const rows = must(await db.from("cards").upsert(part, { onConflict: "language_code,key" }).select("id, key"), "cards");
    for (const r of rows) cardId.set(r.key, r.id);
  }
  // Topic links: replace for the seeded cards
  const ids = [...cardId.values()];
  for (const part of chunk(ids, 200)) must(await db.from("card_topics").delete().in("card_id", part), "card_topics delete");
  const links = b.cards.flatMap((c) =>
    (c.topics ?? []).map((t) => ({ card_id: cardId.get(c.key), topic_id: topicId.get(t) })).filter((l) => l.card_id && l.topic_id),
  );
  for (const part of chunk(links)) must(await db.from("card_topics").insert(part), "card_topics");
  console.log(`  ✓ ${cardId.size} cards, ${links.length} topic links`);

  // Questions
  const qRows = [];
  for (const q of b.questions) {
    qRows.push({
      language_code: lang, key: q.key, level_id: q.level ? levelId.get(q.level) ?? null : null,
      topic_id: q.topic ? topicId.get(q.topic) ?? null : null, kind: q.kind, instruction: nul(q.instruction),
      instruction_translation: nul(q.instruction_translation), passage: nul(q.passage), passage_translation: nul(q.passage_translation),
      prompt: nul(q.prompt), prompt_translation: nul(q.prompt_translation), audio_text: nul(q.audio_text),
      audio_translation: nul(q.audio_translation), audio_path: await uploadMedia(lang, q.audio),
      options: q.options.map((o) => (typeof o === "string" ? { text: o, translation: null } : { text: o.text, translation: nul(o.translation) })),
      answer: q.answer, explanation: nul(q.explanation),
    });
  }
  for (const part of chunk(qRows)) must(await db.from("questions").upsert(part, { onConflict: "language_code,key" }), "questions");
  console.log(`  ✓ ${qRows.length} questions`);

  // Script characters
  const chRows = [];
  for (const [i, ch] of b.characters.entries()) {
    chRows.push({
      language_code: lang, char: ch.char, name: nul(ch.name), kind: ch.kind, romanization: nul(ch.romanization), ipa: nul(ch.ipa),
      sound_hint: nul(ch.sound_hint), sample_syllable: nul(ch.sample_syllable), example_term: nul(ch.example_term),
      example_romanization: nul(ch.example_romanization), example_meaning: nul(ch.example_meaning), mnemonic: nul(ch.mnemonic),
      audio_path: await uploadMedia(lang, ch.audio), sort_order: ch.sort_order ?? i,
    });
  }
  if (chRows.length) must(await db.from("characters").upsert(chRows, { onConflict: "language_code,char" }), "characters");
  console.log(`  ✓ ${chRows.length} script characters`);
}

try {
  // A language opens once its content is in. One that is open already stays open meanwhile.
  const open = new Set(must(await db.from("languages").select("code").eq("is_active", true), "languages").map((l) => l.code));
  const rows = requested.length ? languages.filter((l) => langs.includes(l.code)) : languages;
  must(
    await db.from("languages").upsert(
      rows.map((l) => ({
        code: l.code, name: l.name, native_name: l.native_name, flag: nul(l.flag), tts_locale: l.tts_locale,
        script_name: nul(l.script_name), has_romanization: !!l.has_romanization, is_active: !!l.is_active && open.has(l.code),
        sort_order: l.sort_order ?? 0, accent: nul(l.accent), tagline: nul(l.tagline),
      })),
      { onConflict: "code" },
    ),
    "languages",
  );
  console.log(`✓ ${rows.length} languages`);
  for (const lang of langs) {
    await seedLanguage(lang);
    if (rows.find((l) => l.code === lang)?.is_active) must(await db.from("languages").update({ is_active: true }).eq("code", lang), "open the language");
  }

  const site = process.env.SITE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (site && secret) {
    const res = await fetch(`${site.replace(/\/$/, "")}/api/revalidate`, { method: "POST", headers: { Authorization: `Bearer ${secret}` } });
    console.log(res.ok ? `\n✓ Revalidated ${site}` : `\n! Revalidate failed (${res.status})`);
  } else {
    console.log("\nTip: set SITE_URL + REVALIDATE_SECRET to refresh the live site's cache automatically.");
  }
  console.log("\nDone.");
} catch (err) {
  console.error(`\n✗ ${err.message}`);
  process.exit(1);
}
