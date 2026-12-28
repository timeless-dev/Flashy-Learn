import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildExercise, checkpointTest, isRightOrder, lessonTest, practiceRound, wordExercise, writtenExercise } from "../src/lib/lessons/exercises.ts";
import { bestLesson, lessonFor, lessonNumber, nextLesson } from "../src/lib/lessons/links.ts";
import { checkpointPassed, lessonResults, passMark } from "../src/lib/lessons/results.ts";
import { sameAnswer } from "../src/lib/utils.ts";
import { fileURLToPath } from "node:url";
import { joinLetters } from "../src/lib/hangul.ts";
import { fillExercise, mistakeExercise, soundRound } from "../src/lib/lessons/exercises.ts";
import { added, wordGroups } from "../src/lib/lessons/parts.ts";
import { chineseProblems, chineseTexts, germanProblems, japaneseProblems, japaneseTexts, lessonProblems, readLessons, readUnits, spanishProblems, unitProblems } from "../scripts/lessons-lib.mjs";
import { markPinyin, markTiles } from "../src/lib/chinese.ts";
import { pinyinOf, plainText, romajiOf, rubyParts } from "../src/lib/ruby.ts";

const read = (lang, file) => JSON.parse(readFileSync(new URL(`../content/${lang}/${file}.json`, import.meta.url), "utf8"));
const LANGS = ["ko", "ja", "zh", "es", "de"];
const data = Object.fromEntries(
  LANGS.map((lang) => {
    const cards = read(lang, "cards").map((c) => ({ ...c, id: c.key }));
    return [lang, { cards, byKey: new Map(cards.map((c) => [c.key, c])), lessons: readLessons(fileURLToPath(new URL(`../content/${lang}`, import.meta.url))) }];
  }),
);

const unitsOf = (lang) => readUnits(fileURLToPath(new URL(`../content/${lang}`, import.meta.url)));
const UNITS = unitsOf("ko");
const PINYIN = read("zh", "pinyin");
const COURSES = { ko: "korean", ja: "japanese", zh: "chinese", es: "spanish", de: "german" };

test("a full course has 100 lessons in 20 units, in the order the site imports them", () => {
  for (const [lang, file] of Object.entries(COURSES)) {
    const units = unitsOf(lang);
    assert.deepEqual(unitProblems(units), [], lang);
    assert.equal(units.length, 20, lang);
    const code = readFileSync(new URL(`../src/lib/lessons/${file}.ts`, import.meta.url), "utf8");
    assert.deepEqual([...code.matchAll(/\/\d\d-([a-z0-9-]+)\.json/g)].map((m) => m[1]), units.map((u) => u.slug), lang);
  }
});

test("the ten lessons Japanese started with are still there, and so are their checkpoints", () => {
  const slugs = data.ja.lessons.map((l) => l.slug);
  for (const s of ["say-hello", "introduce-yourself", "yes-no-questions", "this-and-that", "numbers-and-shopping", "family-and-friends", "daily-routine-verbs", "places-and-going", "time-and-days", "likes"]) assert.ok(slugs.includes(s), s);
  const passed = (mode) => unitsOf("ja").filter((u) => checkpointPassed(lessonResults([{ mode, total: 10, correct: 9 }]), { id: u.slug, oldCheckpoint: u.oldCheckpoint })).map((u) => u.slug);
  assert.deepEqual(passed("checkpoint:1"), ["first-words"]);
  assert.deepEqual(passed("checkpoint:2"), ["first-verbs"]);
});

test("Japanese in lessons carries its reading: kana above the kanji, romaji from the spaces", () => {
  const text = "{私|わたし} は {3時|さんじ} に お{茶|ちゃ} を {飲|の}みます。";
  assert.equal(plainText(text), "私は3時にお茶を飲みます。");
  assert.equal(romajiOf(text), "watashi wa sanji ni ocha o nomimasu");
  // A kanji that is read は is a word, not the particle.
  assert.equal(romajiOf("{歯|は} は {白|しろ}い です。"), "ha wa shiroi desu");
  assert.equal(romajiOf("{歯|は} を みがきます。"), "ha o migakimasu");
  assert.deepEqual(rubyParts("お{茶|ちゃ} を"), [{ text: "お", ruby: null }, { text: "茶", ruby: "ちゃ" }, { text: "を", ruby: null }]);
  assert.equal(plainText("after {食|た}べる form"), "after 食べる form");
  // Other languages stay as they are.
  assert.equal(plainText("저는 학생이에요."), "저는 학생이에요.");
  assert.deepEqual(japaneseProblems(text), []);
  assert.match(japaneseProblems("私 は {学生|がくせい} です。").join(), /no reading for 私/);
  assert.match(japaneseProblems("{私|わたし}は {学生|がくせい} です。").join(), /needs a space/);
  for (const l of data.ja.lessons) for (const t of japaneseTexts(l)) assert.ok(!/[{}|]/.test(plainText(t)) && !/[{}|\u3041-\u9fff]/.test(romajiOf(t)), `${l.slug}: ${t}`);
});

test("the ten lessons Chinese started with are still there, and so are their checkpoints", () => {
  const slugs = data.zh.lessons.map((l) => l.slug);
  for (const s of ["say-hello", "introduce-yourself", "who-you-are", "yes-no-questions", "numbers-and-prices", "my-family", "order-food", "where-is-it", "time-and-days", "likes-and-descriptions"]) assert.ok(slugs.includes(s), s);
  const passed = (mode) => unitsOf("zh").filter((u) => checkpointPassed(lessonResults([{ mode, total: 10, correct: 9 }]), { id: u.slug, oldCheckpoint: u.oldCheckpoint })).map((u) => u.slug);
  assert.deepEqual(passed("checkpoint:1"), ["first-words"]);
  assert.deepEqual(passed("checkpoint:2"), ["everyday-verbs"]);
});

test("Chinese in lessons gets the pinyin of its words, and 不 and 一 follow the word after them", () => {
  const words = { 我: "wǒ", 是: "shì", 去: "qù", 来: "lái", 学生: "xuésheng", 个: "gè", 本: "běn", 书: "shū", 看: "kàn", 月: "yuè", 高: "gāo", 得: "de", 很: "hěn" };
  const say = (t) => pinyinOf(markPinyin(t, words));
  assert.equal(markPinyin("我 是 学生。", words), "{我|wǒ} {是|shì} {学生|xuésheng}。");
  assert.equal(plainText(markPinyin("我 是 学生。", words)), "我是学生。");
  assert.equal(say("我 不 是 学生，我 不 来。"), "wǒ bú shì xuésheng, wǒ bù lái");
  assert.equal(say("去 不 去？"), "qù bu qù?");
  assert.equal(say("一 个 学生 看 一 本 书。"), "yí ge xuésheng kàn yì běn shū");
  assert.equal(say("看 一 看，一 月"), "kàn yi kàn, yī yuè");
  const where = { ...words, 在: "zài", 桌子: "zhuōzi", 房间: "fángjiān", 里: "lǐ", 上: "shàng", 课: "kè" };
  assert.equal(pinyinOf(markPinyin("书 在 桌子 上，我 在 房间 里 上 课。", where)), "shū zài zhuōzi shang, wǒ zài fángjiān li shàng kè");
  // The lesson says it itself when a character has another reading.
  assert.equal(say("我 {长|zhǎng} 得 很 高。"), "wǒ zhǎng de hěn gāo");
  assert.deepEqual(markTiles(["我", "不", "去"], words), ["{我|wǒ}", "{不|bú}", "{去|qù}"]);
  // A note in English keeps its spaces.
  assert.equal(plainText(markPinyin("person + 是", words)), "person + 是");
  assert.match(chineseProblems("我 是 医生。", words).join(), /no pinyin for 医生/);
  assert.match(chineseProblems("我 有 3 本 书。", words).join(), /numbers are written in characters/);
  assert.match(chineseProblems("{长|zhǎngdà} 得 高", words).join(), /must be/);
  for (const l of data.zh.lessons) for (const t of chineseTexts(l)) assert.ok(!/[{}|]/.test(plainText(markPinyin(t, PINYIN))) && !/[{}|\u4e00-\u9fff]/.test(pinyinOf(markPinyin(t, PINYIN))), `${l.slug}: ${t}`);
});

test("the ten lessons Spanish started with are still there, and so are their checkpoints", () => {
  const slugs = data.es.lessons.map((l) => l.slug);
  for (const s of ["say-hello", "introduce-yourself", "how-are-you", "things-and-articles", "order-in-a-cafe", "talk-about-family", "daily-verbs", "ask-for-directions", "tell-the-time", "say-what-you-like"]) assert.ok(slugs.includes(s), s);
  const passed = (mode) => unitsOf("es").filter((u) => checkpointPassed(lessonResults([{ mode, total: 10, correct: 9 }]), { id: u.slug, oldCheckpoint: u.oldCheckpoint })).map((u) => u.slug);
  assert.deepEqual(passed("checkpoint:1"), ["who-you-are"]);
  assert.deepEqual(passed("checkpoint:2"), ["places-and-time"]);
});

test("Spanish sentences have both signs, and words to tap say how they sound", () => {
  assert.deepEqual(spanishProblems("Hola, Ana. ¿Cómo estás? ¡Muy bien!"), []);
  assert.match(spanishProblems("Cómo estás?").join(), /needs ¿ and \?/);
  assert.match(spanishProblems("Estoy bien").join(), /full stop/);
  for (let i = 0; i < 20; i++) for (const s of soundRound(["casa", "caza", "pero", "perro", "queso"])) {
    const shown = s.options.map((o) => o.text);
    assert.ok(!(shown.includes("casa") && shown.includes("caza")), "nobody in Latin America can tell them apart");
    if (s.text === "queso") assert.equal(s.options[s.answer].after, "KEH-soh");
  }
  // A question mark or a capital letter doesn't make a word new.
  assert.deepEqual(added("Hoy quiero un té.", "Quiero un té.").filter((w) => w.fresh).map((w) => w.word), ["Hoy"]);
  assert.deepEqual(added("¿Quieres un té?", "Quieres un té.").filter((w) => w.fresh), []);
});

test("the ten lessons German started with are still there, and so are their checkpoints", () => {
  const slugs = data.de.lessons.map((l) => l.slug);
  for (const s of ["greetings-and-thanks", "introduce-yourself", "things-around-you", "yes-no-questions", "numbers-and-ordering", "family", "daily-activities", "where-are-you-from", "days-and-time", "likes-and-dislikes"]) assert.ok(slugs.includes(s), s);
  const passed = (mode) => unitsOf("de").filter((u) => checkpointPassed(lessonResults([{ mode, total: 10, correct: 9 }]), { id: u.slug, oldCheckpoint: u.oldCheckpoint })).map((u) => u.slug);
  assert.deepEqual(passed("checkpoint:1"), ["who-you-are"]);
  assert.deepEqual(passed("checkpoint:2"), ["everyday-verbs"]);
});

test("German words to tap are said the German way, and sentences end with a sign", () => {
  for (let i = 0; i < 20; i++) for (const s of soundRound(["Rad", "Rat", "Wein", "Wien", "Miete", "Mitte"], 3, [], "de")) {
    const shown = s.options.map((o) => o.text);
    assert.ok(!(shown.includes("Rad") && shown.includes("Rat")), "both end in a t");
    if (s.text === "Wein") assert.equal(s.options[s.answer].after, "vighn");
  }
  assert.deepEqual(germanProblems("Hallo, Anna! Wie geht's?"), []);
  assert.match(germanProblems("Mir geht es gut").join(), /full stop/);
  assert.match(germanProblems("mir geht es gut.").join(), /small letter/);
});

test("a word spelled in pinyin and a sound to tap are said in characters", () => {
  const [s] = soundRound(["{妈|mā}", "{麻|má}", "{马|mǎ}", "{骂|mà}"], 1);
  assert.match(s.text, /^\{.\|m.\}$/);
  assert.equal(s.options[s.answer].text, pinyinOf(s.text));
  assert.equal(s.options[s.answer].after, `${plainText(s.text)} ${pinyinOf(s.text)}`);
  const [c] = soundRound(["人", "大", "口"], 1, [{ char: "人", sound: "rén: person", say: "人" }, { char: "大", sound: "dà: big", say: "大" }, { char: "口", sound: "kǒu: mouth", say: "口" }]);
  assert.match(c.options[c.answer].after, /: /);
});

test("the ten lessons Korean started with are still there, so nobody loses a result", () => {
  const slugs = data.ko.lessons.map((l) => l.slug);
  for (const s of ["say-hello", "introduce-yourself", "what-is-this", "order-food-and-drink", "numbers-and-prices", "family-and-people", "daily-verbs", "where-is-it", "days-and-time", "likes-and-wishes"]) assert.ok(slugs.includes(s), s);
});

test("a checkpoint passed in the first ten Korean lessons still shows as passed", () => {
  const pass = (mode) => lessonResults([{ mode, total: 10, correct: 9 }]);
  const passed = (results) => UNITS.filter((u) => checkpointPassed(results, { id: u.slug, oldCheckpoint: u.oldCheckpoint })).map((u) => u.slug);
  assert.deepEqual(passed(pass("checkpoint:1")), ["first-words"]);
  assert.deepEqual(passed(pass("checkpoint:2")), ["first-verbs"]);
  assert.deepEqual(passed(pass("checkpoint:describe")), ["describe"]);
  assert.deepEqual(passed(lessonResults([{ mode: "checkpoint:1", total: 10, correct: 5 }])), []);
  // Short courses still count their checkpoints.
  assert.ok(checkpointPassed(pass("checkpoint:2"), { id: 2 }));
});

test("the next lesson follows what was passed, and nobody is sent back to the first letters", () => {
  const lessons = data.ko.lessons;
  const next = (...slugs) => nextLesson(lessons, (l) => slugs.includes(l.slug))?.slug;
  const old = ["say-hello", "introduce-yourself", "what-is-this", "order-food-and-drink", "numbers-and-prices", "family-and-people", "daily-verbs", "where-is-it", "days-and-time", "likes-and-wishes"];
  assert.equal(next(), "hangul-first-letters");
  assert.equal(next("hangul-first-letters"), "hangul-g-d-r-b");
  assert.equal(next("say-hello"), "introduce-yourself");
  assert.equal(next(...old), "this-that-over-there"); // the first lesson that is new to them
  assert.equal(next(lessons.at(-1).slug), "hangul-first-letters"); // nothing after it: what is left
  assert.equal(next(...lessons.map((l) => l.slug)), undefined);
});

test("lessons are numbered by unit, and in a short course from 1", () => {
  assert.deepEqual([0, 4, 5, 99].map((i) => lessonNumber(i, true)), ["1.1", "1.5", "2.1", "20.5"]);
  assert.deepEqual([0, 9].map((i) => lessonNumber(i, false)), ["1", "10"]);
  // Every lesson has the number of the unit it stands in.
  data.ko.lessons.forEach((l, i) => assert.ok(UNITS[Number(lessonNumber(i, true).split(".")[0]) - 1].lessons.some((x) => x.slug === l.slug), l.slug));
});

test("letters join into blocks, and a consonant before a vowel starts the next one", () => {
  assert.equal(joinLetters([..."ㄴㅏㅁㅜ"]), "나무");
  assert.equal(joinLetters([..."ㅇㅏㄴㄴㅕㅇ"]), "안녕");
  assert.equal(joinLetters([..."ㅅㅜㅂㅏㄱ"]), "수박");
  assert.equal(joinLetters(["ㄴ", "ㅏ", "ㅁ"]), "남");
  assert.equal(joinLetters(["ㅏ"]), "ㅏ");
});

test("the pieces of a sentence are grouped by its written words", () => {
  const parts = ["저", "는", "학생", "이에요"].map((t) => ({ t, means: "" }));
  assert.deepEqual(wordGroups("저는 학생이에요.", parts), [[0, 1], [2, 3]]);
  assert.deepEqual(added("저는 학생이에요.", "학생이에요."), [{ word: "저는", fresh: true }, { word: "학생이에요.", fresh: false }]);
  assert.ok(added("저는 학생이에요.", undefined).every((w) => !w.fresh));
  // Chinese has no space after a comma, and 不 with another tone is still the same word.
  const zh = ["不", "是", "我"].map((t) => ({ t, means: "" }));
  assert.deepEqual(wordGroups("不 是，我", zh), [[0], [1], [2]]);
  assert.deepEqual(added("{不|bú} {去|qù}", "{不|bù}。").map((w) => w.fresh), [false, true]);
  // A reading can have a space inside.
  assert.deepEqual(added("{叫|jiào} {李明|Lǐ Míng}。", "{叫|jiào}。").map((w) => w.word), ["{叫|jiào}", "{李明|Lǐ Míng}。"]);
});

test("every key sentence splits into its written words", () => {
  for (const l of data.ko.lessons.filter((x) => x.sentence)) {
    const { text, parts } = l.sentence;
    // A piece can be two words that belong together: 마크 씨.
    const inside = parts.reduce((n, p) => n + p.t.trim().split(/\s+/).length - 1, 0);
    assert.equal(wordGroups(text, parts).length, text.split(/\s+/).length - inside, l.slug);
  }
});

test("gaps, mistakes and sounds keep their right answer, and blocks that sound alike never meet", () => {
  for (let i = 0; i < 30; i++) {
    const f = fillExercise({ text: "저__ 학생이에요.", translation: "", options: ["은", "는", "가"], answer: 1, why: "" }, "x");
    assert.equal(f.options[f.answer].text, "는");
    const m = mistakeExercise({ en: "", wrong: "a", right: "b", why: "" }, "x");
    assert.equal(m.options[m.answer].text, "b");
    for (const s of soundRound(["애", "에", "개", "게", "왜", "웨", "외", "나"])) {
      assert.equal(s.options[s.answer].text, s.text);
      const shown = s.options.map((o) => o.text).join("");
      assert.ok(!/애.*에|에.*애|개.*게|게.*개|[왜웨외].*[왜웨외]/.test(shown), shown);
    }
  }
});

test("kana to tap keep their sounds apart: お and を never meet", () => {
  for (let i = 0; i < 30; i++) for (const s of soundRound(["お", "を", "か", "きゃ", "じ", "ぢ"])) {
    assert.equal(s.options[s.answer].text, s.text);
    const shown = s.options.map((o) => o.text);
    assert.ok(!(shown.includes("お") && shown.includes("を")) && !(shown.includes("じ") && shown.includes("ぢ")), shown.join());
  }
});

test("every language has complete lessons", () => {
  for (const lang of LANGS) assert.deepEqual(lessonProblems(lang, data[lang].lessons, data[lang].cards), [], lang);
});

test("the check finds an unknown word and a wrong answer index", () => {
  const { lessons, cards } = data.ko;
  const broken = structuredClone(lessons);
  broken[0].words[0] = "no-such-word";
  broken[1].test[0].answer = 9;
  const problems = lessonProblems("ko", broken, cards).join("\n");
  assert.match(problems, /unknown word "no-such-word"/);
  assert.match(problems, /answer is out of range/);
});

test("every lesson gives a full test with one right answer per question", () => {
  for (const lang of LANGS) {
    for (const lesson of data[lang].lessons) {
      const cards = lesson.words.map((k) => data[lang].byKey.get(k));
      for (let run = 0; run < 20; run++) {
        const t = lessonTest(lesson, cards);
        assert.equal(t.length, 8, `${lang} ${lesson.slug}`);
        assert.equal(practiceRound(cards.slice(0, 4)).length, 3, `${lang} ${lesson.slug} practice`);
        for (const e of t) {
          if (e.kind === "build") assert.equal(isRightOrder(e.build, e.order), false);
          else {
            assert.ok(e.options.length >= 3 && e.options[e.answer]);
            assert.equal(new Set(e.options.map((o) => o.text)).size, e.options.length, `${lang} ${lesson.slug} ${e.id}`);
          }
        }
      }
    }
  }
});

test("a checkpoint has ten questions", () => {
  for (const lang of LANGS) {
    const all = data[lang].lessons;
    for (const part of all.flatMap((_, i) => (i % 5 ? [] : [all.slice(i, i + 5)]))) {
      const cards = part.flatMap((l) => l.words).map((k) => data[lang].byKey.get(k));
      assert.equal(checkpointTest(part, cards).length, 10, lang);
    }
  }
});

test("a word with the same meaning is never a wrong option", () => {
  const card = (id, term, meaning) => ({ id, term, meaning, pronunciation: null, romanization: null });
  const word = card("a", "채소", "vegetable");
  const pool = [word, card("b", "야채", "vegetable"), card("c", "물", "water"), card("d", "집", "house"), card("e", "책", "book")];
  for (let i = 0; i < 30; i++) {
    const e = wordExercise(word, pool, "reverse");
    assert.ok(!e.options.some((o) => o.text === "야채"));
    assert.equal(e.options[e.answer].text, "채소");
  }
  assert.ok(sameAnswer(word, pool[1]));
  assert.equal(wordExercise(word, pool.slice(0, 3), "meaning"), null);
});

test("shuffled written questions keep their right answer", () => {
  for (let i = 0; i < 30; i++) {
    const e = writtenExercise({ q: "?", options: ["a", "b", "c"], answer: 2, why: "" }, "x");
    assert.equal(e.options[e.answer].text, "c");
  }
});

test("another right order of the sentence counts, and equal tiles can swap", () => {
  const build = { en: "", tiles: ["Heute", "gehe", "ich", "nach Hause."], also: [["ich", "gehe", "Heute", "nach Hause."]] };
  assert.equal(isRightOrder(build, [0, 1, 2, 3]), true);
  assert.equal(isRightOrder(build, [2, 1, 0, 3]), true);
  assert.equal(isRightOrder(build, [1, 0, 2, 3]), false);
  assert.equal(isRightOrder({ en: "", tiles: ["a", "b", "a"] }, [2, 1, 0]), true);
  assert.equal(buildExercise(build, "x").order.length, 4);
});

test("6 of 8 and 8 of 10 pass", () => {
  assert.equal(passMark(8), 6);
  assert.equal(passMark(10), 8);
});

test("the best attempt counts, a pass stays a pass, and other quizzes are ignored", () => {
  const r = lessonResults([
    { mode: "lesson:a", total: 8, correct: 7 },
    { mode: "lesson:a", total: 8, correct: 3 },
    { mode: "lesson:b", total: 8, correct: 5 },
    { mode: "mixed", total: 10, correct: 10 },
  ]);
  assert.deepEqual([...r], [["lesson:a", { best: 7, total: 8, passed: true }], ["lesson:b", { best: 5, total: 8, passed: false }]]);
});

test("a missed word leads to its lesson, and results suggest the lesson with the most of them", () => {
  const links = { lessons: [{ slug: "a", title: "A", no: "1.1" }, { slug: "b", title: "B", no: "1.2" }], words: { x: 0, y: 1, z: 1 } };
  assert.deepEqual(lessonFor(links, "x"), { slug: "a", title: "A", no: "1.1" });
  assert.equal(lessonFor(links, "unknown"), null);
  assert.equal(bestLesson(links, ["x", "y", "z"]).slug, "b");
  assert.equal(bestLesson(links, ["x", "y"]).slug, "a");
  assert.equal(bestLesson(links, ["x", "x", "y", "z"]).count, 2);
  assert.equal(bestLesson(links, ["unknown"]), null);
});
