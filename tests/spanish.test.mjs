// How Spanish words sound, for the lessons about letters.

import assert from "node:assert/strict";
import { test } from "node:test";
import { heardSpanish, spanishSound } from "../src/lib/spanish.ts";

test("a Spanish word is read by its letters, with the loud syllable in capitals", () => {
  const sounds = {
    casa: "KAH-sah", queso: "KEH-soh", gente: "HEHN-teh", guitarra: "ghee-TAH-rrah", "pingüino": "peen-GWEE-noh", zapato: "thah-PAH-toh", cena: "THEH-nah", ciudad: "thyoo-DAHD",
    calle: "KAH-yeh", "año": "AH-nyoh", hola: "OH-lah", perro: "PEH-rroh", pero: "PEH-roh", rojo: "RROH-hoh", vino: "BEE-noh", noche: "NOH-cheh",
    libro: "LEE-broh", siempre: "SYEHM-preh", agua: "AH-gwah", bueno: "BWEH-noh", cinco: "THEEN-koh", inglés: "een-GLEHS", yo: "yoh", muy: "mwee", soy: "sohy", y: "ee",
    hotel: "oh-TEHL", examen: "ehk-SAH-mehn", árbol: "AHR-bohl", "canción": "kahn-THYOHN", "teléfono": "teh-LEH-foh-noh", "día": "DEE-ah", "país": "pah-EES", "cuídate": "KWEE-dah-teh", "veintiún": "behyn-TYOON", "leí": "leh-EE", hablo: "AH-bloh", "habló": "ah-BLOH", pan: "pahn",
  };
  for (const [word, sound] of Object.entries(sounds)) assert.equal(spanishSound(word), sound, word);
});

test("casa and caza can't be told apart everywhere, papa and papá can", () => {
  for (const [a, b] of [["casa", "caza"], ["vaca", "baca"], ["ola", "hola"], ["tubo", "tuvo"], ["valla", "vaya"]]) assert.equal(heardSpanish(a), heardSpanish(b));
  for (const [a, b] of [["papa", "papá"], ["pero", "perro"], ["cana", "caña"], ["paja", "paga"]]) assert.notEqual(heardSpanish(a), heardSpanish(b));
});
