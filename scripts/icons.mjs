// Makes the icon files from the octopus in src/components/art/octopus-shapes.ts. Run "npm run icons" after changing it.
import { writeFileSync } from "node:fs";
import sharp from "sharp"; // comes with Next.js
import { OCTOPUS } from "../src/components/art/octopus-shapes.ts";

const TOMATO = "#f8410f";
const file = (path) => new URL(`../${path}`, import.meta.url);

/** `size` is how much of the tile the octopus fills, `corner` how round the tile is, both out of 100. */
const tile = (size, corner) => {
  const edge = (100 - size) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${corner}" fill="${TOMATO}"/><g transform="translate(${edge} ${edge}) scale(${size / 100})">${OCTOPUS}</g></svg>`;
};
const png = (svg, px) => sharp(Buffer.from(svg), { density: (72 * px) / 100 }).resize(px, px).png().toBuffer();

/** An .ico file is a small table of contents followed by one PNG per size. */
async function ico(svg, sizes) {
  const images = await Promise.all(sizes.map((px) => png(svg, px)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((px, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(px, at);
    head.writeUInt8(px, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(images[i].length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += images[i].length;
  });
  return Buffer.concat([head, ...images]);
}

const tab = tile(88, 24);
const home = tile(74, 0); // phones round the corners themselves
const files = {
  "src/app/icon.svg": tab,
  "src/app/favicon.ico": await ico(tab, [16, 32, 48]),
  "src/app/apple-icon.png": await png(home, 180),
  "public/icon-192.png": await png(tab, 192),
  "public/icon-512.png": await png(tab, 512),
  "public/icon-maskable-512.png": await png(tile(62, 0), 512), // Android may crop it to a circle
};
for (const [path, data] of Object.entries(files)) writeFileSync(file(path), data);
console.log(`Made ${Object.keys(files).length} icons.`);
