// How German words sound, worked out from their spelling, for the lessons about letters.
import assert from "node:assert/strict";
import { test } from "node:test";
import { germanSound, heardGerman } from "../src/lib/german.ts";

test("a German word is written the way it sounds, with the loud part in capitals", () => {
  const sounds = {
    Tag: "tahk", Bett: "bet", Name: "NAH-muh", Sonne: "ZON-uh", Miete: "MEE-tuh", Mitte: "MIT-uh", Tee: "tay", Brot: "broht", Uhr: "oor", du: "doo", gehen: "GAY-uhn",
    schön: "shöhn", grün: "grühn", fünf: "fünf", Küche: "KÜKH-uh", Käse: "KEH-zuh", Straße: "SHTRAH-suh", Fuß: "foos", Löffel: "LÖF-uhl",
    Ei: "igh", Bier: "beer", Wein: "vighn", Haus: "hows", Mädchen: "MEHT-khuhn", neu: "noy", Häuser: "HOY-zer", Kaiser: "KIGH-zer",
    Vogel: "FOH-guhl", Zug: "tsook", Wasser: "VAS-er", Schule: "SHOO-luh", Stuhl: "shtool", Sport: "shport", Milch: "milkh", Buch: "bookh", Nacht: "nakht", Katze: "KATS-uh", Hund: "hunt",
    Fenster: "FEN-ster", Lampe: "LAM-puh", Apfel: "AP-fuhl", sechs: "zeks", Ring: "ring", Jacke: "YAK-uh", gelb: "gelp", Quark: "kvark", Bus: "bus",
  };
  for (const [word, sound] of Object.entries(sounds)) assert.equal(germanSound(word), sound, word);
});

test("words that sound the same can't both be offered to tap", () => {
  for (const [a, b] of [["Rad", "Rat"], ["Bären", "Beeren"], ["seid", "seit"], ["mehr", "Meer"], ["Lerche", "Lärche"]]) assert.equal(heardGerman(a), heardGerman(b), a);
  for (const [a, b] of [["Miete", "Mitte"], ["Bett", "Beet"], ["schon", "schön"], ["Kuchen", "Küche"], ["Wein", "Wien"], ["Stadt", "Staat"], ["Ofen", "offen"]]) assert.notEqual(heardGerman(a), heardGerman(b), a);
});
