import assert from "node:assert/strict";
import { test } from "node:test";
import { parseExample, clozeParts } from "../src/lib/example.ts";
import { furigana, kanaSounds, kanaToRomaji, moras, plainReading } from "../src/lib/japanese.ts";
import { splitPinyin, toneOf } from "../src/lib/chinese.ts";
import { firstHint, levelBadge, mixedReading, searcher, spokenTerm, termSize } from "../src/lib/study-text.ts";
import { speechChunks, spokenText } from "../src/lib/tts.ts";
import { fold } from "../src/lib/utils.ts";

test("search finds words without their accents, and leaves other scripts whole", () => {
  assert.equal(fold("Péngyou"), "pengyou");
  assert.equal(fold("el NIÑO"), "el nino");
  assert.equal(fold("schön"), "schon");
  assert.equal(fold("がっこう"), "がっこう");
  assert.equal(fold("한국어"), "한국어");
});

test("words with several readings are spoken from their kana", () => {
  assert.equal(spokenTerm({ term: "昨日", pronunciation: "きのう" }, "ja"), "きのう");
  assert.equal(spokenTerm({ term: "空", pronunciation: "そら" }, "ja"), "そら");
  assert.equal(spokenTerm({ term: "図書館", pronunciation: "としょかん" }, "ja"), "図書館");
  assert.equal(spokenTerm({ term: "〜について", pronunciation: "〜 に ついて" }, "ja"), "について");
  assert.equal(spokenTerm({ term: "der Hund", pronunciation: null }, "de"), "der Hund");
  assert.equal(spokenTerm({ term: "ir a + infinitivo", pronunciation: null }, "es"), "ir a, infinitivo");
  assert.equal(spokenTerm({ term: "je …, desto …", pronunciation: null }, "de"), "je, desto");
  assert.equal(spokenTerm({ term: "me gusta / me gustan", pronunciation: null }, "es"), "me gusta, me gustan");
  assert.equal(spokenTerm({ term: "¿Qué hora es?", pronunciation: null }, "es"), "¿Qué hora es?");
});

test("parseExample strips the braces and remembers where they were", () => {
  assert.deepEqual(parseExample("Ich sehe den {Hund}."), { example: "Ich sehe den Hund.", example_marks: [[13, 17]] });
  assert.deepEqual(parseExample("Ich {stehe} um sieben {auf}."), { example: "Ich stehe um sieben auf.", example_marks: [[4, 9], [20, 23]] });
  assert.deepEqual(parseExample("저는 물을 마셔요."), { example: "저는 물을 마셔요.", example_marks: null });
  assert.deepEqual(parseExample(null), { example: null, example_marks: null });
  assert.deepEqual(parseExample("  "), { example: null, example_marks: null });
});

test("clozeParts blanks only the marked words", () => {
  const ja = parseExample("私は{水}を飲む。");
  assert.deepEqual(clozeParts(ja.example, ja.example_marks), [
    { text: "私は", blank: false },
    { text: "水", blank: true },
    { text: "を飲む。", blank: false },
  ]);
  const de = parseExample("{Stehst} du früh {auf}?");
  assert.deepEqual(clozeParts(de.example, de.example_marks).map((p) => p.blank), [true, false, true, false]);
});

test("kana to romaji", () => {
  const cases = {
    たべる: "taberu", がっこう: "gakkou", きって: "kitte", まっちゃ: "matcha", しゃしん: "shashin", コーヒー: "koohii", ラーメン: "raamen",
    パーティー: "paatii", こんや: "kon'ya", けんい: "ken'i", さんぽ: "sanpo", ファイル: "fairu", チェック: "chekku", ウィルス: "wirusu",
    ぎゅうにゅう: "gyuunyuu", ジュース: "juusu", デュエット: "dyuetto", ヴァイオリン: "vaiorin", つづく: "tsuzuku", はなぢ: "hanaji", シェフ: "shefu",
  };
  for (const [kana, romaji] of Object.entries(cases)) assert.equal(kanaToRomaji(kana), romaji, kana);
  assert.equal(kanaToRomaji("わたし は みず を のみます。"), "watashi wa mizu o nomimasu.");
  assert.equal(kanaToRomaji("えき へ いきます。"), "eki e ikimasu.");
  assert.equal(kanaToRomaji("は を みがきます。"), "ha o migakimasu.");
  assert.equal(kanaToRomaji("ね も は も ない"), "ne mo ha mo nai");
  assert.equal(kanaToRomaji("くさ の は に"), "kusa no ha ni");
  assert.equal(kanaToRomaji("いち たす いち は に です。"), "ichi tasu ichi wa ni desu.");
  assert.equal(kanaToRomaji("やすい の は あります か"), "yasui no wa arimasu ka");
  assert.equal(kanaToRomaji("こんにち は"), "konnichi wa");
  assert.equal(kanaToRomaji("はは は げんき です。"), "haha wa genki desu.");
  assert.equal(kanaToRomaji("あさ は、みず を のみます。そう です。"), "asa wa, mizu o nomimasu. sou desu.");
  assert.equal(kanaToRomaji("それ は「はは」と よみます！"), "sore wa \"haha\" to yomimasu!");
  assert.equal(kanaToRomaji("「はい、そう です」 と いいました。"), "\"hai, sou desu\" to iimashita.");
});

test("moras keep small kana together", () => {
  assert.deepEqual(moras("きょう"), ["きょ", "う"]);
  assert.deepEqual(moras("がっこう"), ["が", "っ", "こ", "う"]);
  assert.deepEqual(moras("コーヒー"), ["コ", "ー", "ヒ", "ー"]);
  assert.deepEqual(moras("ファン"), ["ファ", "ン"]);
});

test("furigana lines the reading up with the kanji", () => {
  const r = (t, k) => furigana(t, k)?.map((s) => (s.ruby ? `${s.text}[${s.ruby}]` : s.text)).join("");
  assert.equal(r("私は水を飲みます。", "わたし は みず を のみます。"), "私[わたし]は水[みず]を飲[の]みます。");
  assert.equal(r("母は花が好きです。", "はは は はな が すき です。"), "母[はは]は花[はな]が好[す]きです。");
  assert.equal(r("毎朝新聞を読む。", "まいあさ しんぶん を よむ。"), "毎朝新聞[まいあさしんぶん]を読[よ]む。");
  assert.equal(r("3時に駅で会う。", "さんじ に えき で あう。"), "3時[さんじ]に駅[えき]で会[あ]う。");
  assert.equal(r("これはペンです。", "これ は ペン です。"), "これはペンです。");
  assert.equal(furigana("水を飲む。", "おちゃ を のむ。") !== null, true); // structure fits: a wrong reading is for the reviewers to catch
  assert.equal(furigana("水を飲む。", "みず が のむ。"), null);
  assert.equal(plainReading("わたし は みず を のみます。"), "わたしはみずをのみます。");
});

test("pinyin splits into one syllable per character", () => {
  const cases = [
    ["péngyou", 2, ["péng", "you"]], ["nǐ hǎo", 2, ["nǐ", "hǎo"]], ["nǚ'ér", 2, ["nǚ", "ér"]], ["Běijīng", 2, ["Běi", "jīng"]],
    ["nǎr", 2, ["nǎ", "r"]], ["fāng'àn", 2, ["fāng", "àn"]], ["fǎngǎn", 2, ["fǎn", "gǎn"]], ["diànshìjī", 3, ["diàn", "shì", "jī"]],
    ["xiānsheng", 2, ["xiān", "sheng"]], ["Xī'ān", 2, ["Xī", "ān"]], ["lǜsè", 2, ["lǜ", "sè"]], ["yīdiǎnr", 3, ["yī", "diǎn", "r"]],
    ["zhòngzhìchéngchéng", 4, ["zhòng", "zhì", "chéng", "chéng"]], ["ér", 1, ["ér"]], ["xuéshēng", 2, ["xué", "shēng"]], ["yuèliang", 2, ["yuè", "liang"]], ["xiǎngniàn", 2, ["xiǎng", "niàn"]],
  ];
  for (const [p, n, want] of cases) assert.deepEqual(splitPinyin(p, n), want, p);
  assert.equal(splitPinyin("péngyou", 3), null);
  assert.deepEqual(["mā", "má", "mǎ", "mà", "ma", "lǜ", "r"].map(toneOf), [1, 2, 3, 4, 0, 4, 0]);
});

test("levelBadge reads as the exam writes it", () => {
  const b = (name, sort_order = 1) => levelBadge({ name, sort_order });
  assert.deepEqual(["Level 3", "N5", "A1", "C2", "Level 7–9", "Starter"].map((n) => b(n, 4)), ["3", "N5", "A1", "C2", "7–9", "4"]);
});

test("firstHint starts the word, not its article", () => {
  assert.equal(firstHint({ term: "der Hund", pronunciation: null }, "de"), "H");
  assert.equal(firstHint({ term: "sich freuen", pronunciation: null }, "de"), "f");
  assert.equal(firstHint({ term: "la casa", pronunciation: null }, "es"), "c");
  assert.equal(firstHint({ term: "食べる", pronunciation: "たべる" }, "ja"), "た");
  assert.equal(firstHint({ term: "きょう", pronunciation: null }, "ja"), "きょ");
  assert.equal(firstHint({ term: "朋友", pronunciation: "péngyou" }, "zh"), "朋");
  assert.equal(firstHint({ term: "친구", pronunciation: null }, "ko"), "친");
  assert.equal(firstHint({ term: "die", pronunciation: null }, "de"), "d");
});

test("termSize keeps Korean as it was and shrinks long words", () => {
  assert.equal(termSize("물", "ko"), "text-6xl sm:text-7xl");
  assert.equal(termSize("안녕하세요", "ko"), "text-5xl sm:text-6xl");
  assert.equal(termSize("비행기를 타다", "ko"), "text-4xl sm:text-5xl");
  assert.equal(termSize("엘리베이터를 타고 가다", "ko"), "text-3xl sm:text-4xl");
  assert.equal(termSize("die Geschwindigkeitsbegrenzung", "de"), "text-xl sm:text-3xl");
  assert.equal(termSize("der Hund", "de"), "text-5xl sm:text-6xl");
  assert.equal(termSize("水", "ja"), "text-6xl sm:text-7xl");
});

test("speech is cut at sentence ends in every script", () => {
  assert.deepEqual(speechChunks("これは一です。これは二です。", 10), ["これは一です。", "これは二です。"]);
  assert.deepEqual(speechChunks("これは一。これは二。"), ["これは一。これは二。"]);
  assert.deepEqual(speechChunks("안녕하세요. 저는 학생입니다.", 5), ["안녕하세요.", "저는 학생입니다."]);
  assert.deepEqual(speechChunks("안녕하세요. 저는 학생입니다."), ["안녕하세요. 저는 학생입니다."]);
  const long = `${"今日はとても天気がいいので、".repeat(6)}行きます。`;
  assert.ok(speechChunks(long).length > 1);
  assert.equal(speechChunks(long).join(""), long);
});

test("speaker labels are not read aloud", () => {
  assert.equal(spokenText("남자: 안녕하세요.\n여자: 네, 안녕하세요."), "안녕하세요. 네, 안녕하세요.");
  assert.equal(spokenText("男の人：行きますか。\n女の人：はい。"), "行きますか。 はい。");
  assert.equal(spokenText("男：你好。\n女：你好！"), "你好。 你好！");
  assert.equal(spokenText("Hombre: ¿Qué hora es?\nMujer: Son las 10:30."), "¿Qué hora es? Son las 10:30.");
  assert.equal(spokenText("Mann: Wann kommt der Zug?\nFrau: Um 9:15 Uhr."), "Wann kommt der Zug? Um 9:15 Uhr.");
  assert.equal(spokenText("Atención: el tren sale a las 8:00."), "Atención: el tren sale a las 8:00.");
});

test("words with several readings are said in the card's own one", () => {
  const zh = (term, romanization) => spokenTerm({ term, romanization, pronunciation: romanization }, "zh");
  assert.equal(zh("看", "kàn"), "看");
  assert.equal(zh("看", "kān"), "刊");
  assert.equal(zh("长", "zhǎng"), "掌");
  assert.equal(zh("……得", "……de"), "的");
  assert.equal(zh("以……为……", "yǐ……wéi……"), "以，维");
  assert.equal(zh("……不……", "……bù……"), "不");
  assert.equal(zh("东……西……", "dōng……xī……"), "东，西");
  assert.equal(zh("……，好吗", "……, hǎo ma"), "，好吗");
  assert.equal(spokenTerm({ term: "〜人", pronunciation: "〜にん" }, "ja"), "にん");
  assert.equal(spokenTerm({ term: "〜たり〜たりします", pronunciation: "〜たり 〜たり します" }, "ja"), "たり、たりします");
  assert.equal(mixedReading("方", "ja"), true);
  assert.equal(mixedReading("学校", "ja"), false);
  assert.equal(mixedReading("长", "zh"), true);
  assert.equal(mixedReading("人", "ko"), false);
});

test("the word list finds words the way people type them", () => {
  const find = (query, lang, term, romanization = null, meaning = "x") => searcher(query, lang)({ term, meaning, romanization });
  assert.ok(find("", "de", "Hund"));
  assert.ok(find("strasse", "de", "die Straße"));
  assert.ok(find("schoen", "de", "schön"));
  assert.ok(find("schon", "de", "schön"));
  assert.ok(find("Mutter", "de", "die Mutter"));
  assert.ok(find("nihao", "zh", "你好", "nǐ hǎo"));
  assert.ok(find("ni hao", "zh", "你好", "nǐhǎo"));
  assert.ok(find("がっこう", "ja", "学校", "gakkou"));
  assert.ok(find("コーヒー", "ja", "コーヒー", "koohii"));
  assert.ok(!find("ねこ", "ja", "犬", "inu"));
  assert.ok(!find("na mu", "ko", "나무", "namu"));
});

test("the kana of a word keep their own sound, and particles get theirs", () => {
  const sounds = (reading) => kanaSounds(reading).map((k) => k.sound).join(" ");
  assert.equal(sounds("はな"), "ha na");
  assert.equal(sounds("へや"), "he ya");
  assert.equal(sounds("は"), "ha");
  assert.equal(kanaSounds("〜は", "wa")[0].sound, "wa");
  assert.equal(sounds("こんにち は"), "ko n ni chi wa");
  assert.equal(sounds("は が たたない"), "ha ga ta ta na i");
  assert.equal(sounds("きょう"), "kyo u");
});
