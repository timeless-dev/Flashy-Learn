import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { romanizeKorean } from "../src/lib/hangul.ts";
import { addReadings, showReadings } from "../src/lib/readings.ts";
import { readLessons } from "../scripts/lessons-lib.mjs";
import { missingReadings } from "../scripts/readings-lib.mjs";

const read = (lang, file) => JSON.parse(readFileSync(new URL(`../content/${lang}/${file}.json`, import.meta.url), "utf8"));
const maps = { ja: read("ja", "readings"), zh: read("zh", "readings") };
const find = (lang) => (lang === "ko" ? romanizeKorean : (run) => maps[lang][run]);
const shown = (text, lang) => showReadings(addReadings(text, lang, find(lang)), true);

test("Korean follows the sound changes", () => {
  for (const [word, said] of [["감사합니다", "gamsahamnida"], ["같이", "gachi"], ["좋아요", "joayo"], ["읽고", "ilgo"], ["설날", "seollal"], ["닫혀", "dachyeo"], ["안녕히 계세요", "annyeonghi gyeseyo"], ["-(으)ㄹ게요", "-(eu)lgeyo"]])
    assert.equal(romanizeKorean(word), said);
});

test("nearly every Korean card is romanized as on the card", () => {
  const plain = (s) => s.toLowerCase().replace(/[^a-z]/g, "");
  const cards = read("ko", "cards").filter((c) => c.romanization);
  const right = cards.filter((c) => plain(romanizeKorean(c.term)) === plain(c.romanization)).length;
  assert.ok(right / cards.length > 0.98, `${right} of ${cards.length}`);
});

test("a word in an English text gets its reading, once", () => {
  assert.equal(shown("Both start with 안녕히, and 안녕히 means in peace.", "ko"), "Both start with 안녕히 (annyeonghi), and 안녕히 means in peace.");
  assert.equal(shown("공부하다 (study) is a verb.", "ko"), "공부하다 (gongbuhada, study) is a verb.");
  assert.equal(shown("The tag (비빔밥을) shows it.", "ko"), "The tag (비빔밥을 [bibimbabeul]) shows it.");
  assert.equal(shown("네, 학생이에요", "ko"), "네, 학생이에요 (ne, haksaengieyo)");
});

test("a reading that is there already is not repeated", () => {
  assert.equal(shown("我很高兴 (wǒ hěn gāoxìng), I am happy.", "zh"), "我很高兴 (wǒ hěn gāoxìng), I am happy.");
  assert.equal(shown("One itchy finger: ichi, 一.", "ja"), "One itchy finger: ichi, 一.");
  assert.equal(shown("Boys also say 僕 (ぼく).", "ja"), "Boys also say 僕 (boku, ぼく).");
});

test("letters, labels and numbers are left alone", () => {
  for (const text of ["ㄱ looks like a gun", "(가) First part", "It is 10일로 there"]) assert.equal(shown(text, "ko"), text);
  assert.equal(shown("die Katze is a noun", "de"), "die Katze is a noun");
});

test("the readings can be hidden again without a trace", () => {
  for (const [text, lang] of [["안녕히 means in peace. 공부하다 (study), (비빔밥을)", "ko"], ["Boys also say 僕 (ぼく).", "ja"]])
    assert.equal(showReadings(addReadings(text, lang, find(lang)), false), text);
});

test("every Japanese and Chinese phrase in our texts has a reading", () => {
  for (const lang of ["ja", "zh"]) assert.deepEqual(missingReadings(lang, (file) => (file === "lessons" ? readLessons(`content/${lang}`) : read(lang, file)), maps[lang]).slice(0, 20), [], lang);
});

test("a phrase from the cards is read as on its card, and particles by their sound", () => {
  for (const [kana, said] of [["こんにちは", "konnichi wa"], ["こんばんは", "konban wa"], ["おはようございます", "ohayou gozaimasu"], ["では", "de wa"], ["九時半", "kujihan"], ["日本", "nihon"]])
    assert.equal(maps.ja[kana], said);
  assert.equal(shown("Say 気をつける (きをつける) here.", "ja"), "Say 気をつける (ki o tsukeru, きをつける) here.");
});
