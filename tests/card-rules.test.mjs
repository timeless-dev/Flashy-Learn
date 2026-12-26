import assert from "node:assert/strict";
import { test } from "node:test";
import { cardProblems } from "../src/lib/card-rules.ts";
import { visibleStore } from "../src/lib/progress/visible-store.ts";

const GOOD = {
  ja: { term: "水", pronunciation: "みず", meaning: "water", example: "{水}を飲みます。", example_romanization: "みず を のみます。" },
  zh: { term: "朋友", romanization: "péngyou", meaning: "friend", example: "他是我的{朋友}。", example_romanization: "Tā shì wǒ de péngyou." },
  de: { term: "der Hund", meaning: "dog", example: "Der {Hund} schläft." },
  ko: { term: "물", meaning: "water", example: "물을 마셔요." },
};

test("good words pass in every language", () => {
  for (const [lang, card] of Object.entries(GOOD)) assert.deepEqual(cardProblems(card, lang), [], lang);
});

test("each language's own mistakes are found", () => {
  const problems = (lang, patch) => cardProblems({ ...GOOD[lang], ...patch }, lang).join("; ");
  assert.match(problems("ja", { pronunciation: "mizu" }), /has to be kana/);
  assert.match(problems("ja", { example_romanization: "" }), /example's kana reading/);
  assert.match(problems("zh", { romanization: "péng" }), /doesn't fit 朋友/);
  assert.match(problems("de", { example: "Der Hund schläft." }), /mark the word/);
  assert.match(problems("ko", { example: "{물을 마셔요." }), /don't pair up/);
  assert.match(problems("ko", { meaning: "{water}" }), /braces belong in the example only/);
});

const STATES = new Map([["a", { card_id: "a" }], ["b", { card_id: "b" }]]);
const raw = () => ({ kind: "local", loadStates: async () => new Map(STATES), saveState: async () => "saved" });

test("hidden words are left out of the learner's words, not removed", async () => {
  const store = raw();
  const seen = visibleStore(store, async (lang) => new Set(lang === "ko" ? ["a"] : []));
  assert.deepEqual([...(await seen.loadStates("ko")).keys()], ["b"]);
  assert.deepEqual([...(await seen.loadStates("ja")).keys()], ["a", "b"]);
  assert.deepEqual([...(await store.loadStates("ko")).keys()], ["a", "b"]);
  assert.equal(seen.kind, "local");
  assert.equal(await seen.saveState({}), "saved");
});

test("when the hidden list can't load, every word stays", async () => {
  const seen = visibleStore(raw(), async () => {
    throw new Error("offline");
  });
  assert.equal((await seen.loadStates("ko")).size, 2);
});
