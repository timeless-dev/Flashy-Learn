#!/usr/bin/env node
// Checks every content/<lang>/*.json file before you seed.
//   npm run content:check
import { join } from "node:path";
import { CONTENT, languageFolders, loadLanguage, readJson, summary, validate } from "./content-lib.mjs";

const languages = readJson(join(CONTENT, "languages.json"));
let failed = false;
for (const lang of languageFolders()) {
  const bundle = loadLanguage(lang);
  const errors = validate(bundle, languages);
  console.log(`\n■ ${lang}`, JSON.stringify(summary(bundle), null, 2));
  if (errors.length) {
    failed = true;
    console.error(errors.map((e) => `  ✗ ${e}`).join("\n"));
  } else console.log("  ✓ valid");
}
process.exit(failed ? 1 : 0);
