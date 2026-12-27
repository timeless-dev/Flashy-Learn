// Puts the pronunciation behind Korean, Japanese and Chinese words in English text:
// "starts with 안녕히" → "starts with 안녕히 (annyeonghi)".

import { furigana, kanaSound, plainReading } from "./japanese.ts";

const SCRIPT: Record<string, string> = {
  ko: "\\uac00-\\ud7a3\\u3131-\\u3163",
  ja: "\\u3041-\\u3096\\u309d-\\u30fa\\u30fc-\\u30fe\\u3400-\\u9fff々",
  zh: "\\u3400-\\u9fff",
};
const RUN = Object.fromEntries(
  Object.entries(SCRIPT).map(([lang, s]) => {
    const atom = `(?:[${s}]+|[(（][${s}]+[)）])`;
    const start = lang === "ko" ? `(?:\\((?:으|스|이)\\))?[${s}]+` : `[${s}]+`;
    // Words of one phrase stay together, also across a gap (커피__ 아니에요) or a choice (은/는).
    return [lang, new RegExp(`[〜～~]?${start}(?:(?:[/_＿\\-〜～~…·・、。，？！「」『』：]{1,3} ?| )[${s}]+|${atom})*[。？！～〜]*`, "g")];
  }),
);

/** Around every reading that was added, so that people who turned romanization off don't see it. Both are invisible. */
export const START = "\u2063";
export const END = "\u2064";

/** The reading of a piece of text, or null when it isn't known. */
export type Lookup = (run: string) => string | null | undefined;

/** Is "ki o tsukeru" said as きをつける? は and へ can be the particles wa and e. */
const saysKana = (reading: string, kana: string) => {
  const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  const parts = plainReading(kana).split(/([はへ])/).map((p) => (p === "は" ? "[hw]a" : p === "へ" ? "h?e" : letters(kanaSound(p))));
  return new RegExp(`^${parts.join("")}$`).test(letters(reading));
};

const KANA = /^[\u3041-\u30ff\s]+$/;

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");

/** Every piece of Korean, Japanese or Chinese in a text. Loose letters (ㄱ) are left out: the text around them is about their sound. */
export function scriptRuns(text: string, lang: string): { run: string; index: number }[] {
  if (!RUN[lang]) return [];
  // A whole sentence, such as an answer to choose, is read in one go.
  if (!/[A-Za-z]/.test(text) && !/^[^\p{L}]*[ㄱ-ㅣ][^\p{L}]*$/u.test(text)) return new RegExp(`[${SCRIPT[lang]}]`).test(text) ? [{ run: text, index: 0 }] : [];
  return [...text.matchAll(RUN[lang])]
    .map((m) => ({ run: m[0], index: m.index }))
    .filter(({ run, index }) => {
      // "10일": the number belongs to it. "(가)" at the start of a line is only a label.
      if (/[0-9]/.test(text[index - 1] ?? "")) return false;
      if (lang !== "ko") return true;
      return /[\uac00-\ud7a3]/.test(run) && !(/^[가나다라마바]$/.test(run) && /(?:^|\n)\($/.test(text.slice(0, index)));
    });
}

/** Whether a note in brackets already says how the word sounds. */
function saysReading(note: string, reading: string, lang: string): boolean {
  if (lang === "zh" && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(note)) return true;
  const [n, r] = [fold(note), fold(reading)];
  return !!r && (n === r || (r.length > 2 && n.includes(r)));
}

/** Adds the reading the first time each word comes up, unless the text gives it already. */
export function addReadings(text: string, lang: string, lookup: Lookup): string {
  const runs = scriptRuns(text, lang);
  if (!runs.length) return text;
  const words = new Set(text.split(/[^\p{L}\p{M}'’-]+/u).map(fold));
  const letters = fold(text);
  const seen = new Set<string>();
  let out = "";
  let at = 0;
  let skipTo = 0;
  for (const { run, index } of runs) {
    const end = index + run.length;
    if (index < skipTo) continue;
    out += text.slice(at, end);
    at = end;
    if (seen.has(run)) continue;
    seen.add(run);
    const note = /^\s?[(（]([^)）]*)[)）]/.exec(text.slice(end));
    let reading = lookup(run)?.trim();
    if (note && KANA.test(note[1])) {
      // "僕 (ぼく)": the note says how it is read, which beats a dictionary.
      if (furigana(run, note[1]) && !(reading && saysKana(reading, note[1]))) reading = lookup(note[1])?.trim() ?? kanaSound(plainReading(note[1]));
      skipTo = end + note[0].length;
    }
    if (!reading) continue;
    const said = fold(reading);
    if (note) {
      if (saysReading(note[1], reading, lang)) continue;
    } else if (said.length > 2 && (words.has(said) || (said.length > 5 && letters.includes(said)))) continue;
    if (note) {
      // "공부하다 (study)" → "공부하다 (gongbuhada, study)"
      const open = note[0].length - note[1].length - 1;
      out += `${text.slice(end, end + open)}${START}${reading}${note[1].trim() ? ", " : ""}${END}`;
      at = end + open;
      continue;
    }
    const before = text.slice(0, index);
    const inside = (before.match(/[(（]/g)?.length ?? 0) > (before.match(/[)）]/g)?.length ?? 0);
    out += `${START} ${inside ? "[" : "("}${reading}${inside ? "]" : ")"}${END}`;
  }
  return out + text.slice(at);
}

const MARKED = new RegExp(`${START}[^${END}]*${END}`, "g");

/** For the screen: the text without the marks, and without the readings when somebody doesn't want them. */
export const showReadings = (text: string, show: boolean): string => (show ? text.replace(/[\u2063\u2064]/g, "") : text.replace(MARKED, ""));
