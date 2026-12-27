import assert from "node:assert/strict";
import { test } from "node:test";
import { signSides, signTextSize } from "../src/lib/signs.ts";

test("a sign shows a word, then what that word means, then the next word", () => {
  const seen = Array.from({ length: 7 }, (_, turns) => {
    const s = signSides(turns, 3);
    return s.showsMeaning ? `means ${s.meaning}` : `word ${s.word}`;
  });
  assert.deepEqual(seen, ["word 0", "means 0", "word 1", "means 1", "word 2", "means 2", "word 0"]);
});

test("the side you are looking at doesn't change as the sign starts to turn", () => {
  for (let turns = 0; turns < 12; turns++) {
    const now = signSides(turns, 3);
    const next = signSides(turns + 1, 3);
    if (now.showsMeaning) assert.equal(next.meaning, now.meaning);
    else assert.equal(next.word, now.word);
  }
});

test("long words are set smaller, so they fit on the sign", () => {
  assert.equal(signTextSize("你好"), 17);
  assert.ok(signTextSize("안녕하세요") < signTextSize("你好"));
  assert.ok(signTextSize("¡A jugar!") > signTextSize("안녕하세요"));
});
