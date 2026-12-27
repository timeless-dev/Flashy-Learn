import assert from "node:assert/strict";
import { test } from "node:test";
import { deviceOf, isBot, languageOf, needsConsent, sourceOf } from "../src/lib/visits.ts";

const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
  cubot: "Mozilla/5.0 (Linux; Android 13; CUBOT X70) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
  ipad: "Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1",
  galaxyTab: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  googlebot: "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
};

test("Europe, the UK, Switzerland and unknown countries are asked first", () => {
  for (const c of ["DE", "FR", "GR", "IE", "HR", "IS", "LI", "NO", "GB", "CH", "de", null, "", "XX"]) assert.equal(needsConsent(c), true, String(c));
  for (const c of ["NP", "IN", "US", "KR", "BR"]) assert.equal(needsConsent(c), false, c);
});

test("bots and tools are left out, real browsers are not", () => {
  for (const ua of ["", UA.googlebot, "facebookexternalhit/1.1", "curl/8.4.0", "python-requests/2.32", "Mozilla/5.0 HeadlessChrome/140.0", "WhatsApp/2.23"]) assert.equal(isBot(ua), true, ua);
  for (const name of ["iphone", "android", "cubot", "ipad", "galaxyTab", "windows"]) assert.equal(isBot(UA[name]), false, name);
});

test("phones, tablets and computers are told apart", () => {
  assert.equal(deviceOf(UA.iphone), "phone");
  assert.equal(deviceOf(UA.android), "phone");
  assert.equal(deviceOf(UA.ipad), "tablet");
  assert.equal(deviceOf(UA.galaxyTab), "tablet");
  assert.equal(deviceOf(UA.windows), "computer");
});

test("the source is the other site's name only", () => {
  assert.equal(sourceOf("https://www.google.com/search?q=learn+korean", "wordopus.com"), "google.com");
  assert.equal(sourceOf("https://wordopus.com/ko", "www.wordopus.com"), "direct");
  assert.equal(sourceOf("http://localhost:3000/ko", "localhost:3000"), "direct");
  assert.equal(sourceOf("", "wordopus.com"), "direct");
  assert.equal(sourceOf("not a url", "wordopus.com"), "direct");
});

test("the language comes from the address", () => {
  assert.equal(languageOf("/ko/study"), "ko");
  assert.equal(languageOf("/ja"), "ja");
  assert.equal(languageOf("/learn/korean"), null);
  assert.equal(languageOf("/"), null);
});
