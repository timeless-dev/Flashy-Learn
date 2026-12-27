import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { OCTOPUS } from "../src/components/art/octopus-shapes.ts";

const file = (path) => new URL(`../${path}`, import.meta.url);

test('the icons show the octopus of the logo (if not, run "npm run icons")', () => {
  assert.ok(readFileSync(file("src/app/icon.svg"), "utf8").includes(OCTOPUS));
});

test("every icon the app manifest names exists", () => {
  const icons = [...readFileSync(file("src/app/manifest.ts"), "utf8").matchAll(/src: "(\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(icons.length > 0);
  for (const icon of icons) assert.ok(existsSync(file(`public${icon}`)), icon);
});
