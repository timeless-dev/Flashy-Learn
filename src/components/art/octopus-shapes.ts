// The Wordopus octopus as SVG markup, on a 100 x 100 canvas. Plain text, because the logo, the share picture and
// scripts/icons.mjs all draw it. After a change here, run "npm run icons".
const INK = "#1c1210";
const CREAM = "#fff6dc";
const CANDY = "#fb9bd0";
const LEMON = "#f7dc2a";
const LEAF = "#2fb65a";

const mirrored = (shapes: string) => `${shapes}<g transform="matrix(-1 0 0 1 100 0)">${shapes}</g>`;

const arms = (width: number, ...paths: string[]) =>
  `<g fill="none" stroke="${CANDY}" stroke-width="${width}" stroke-linecap="round">${paths.map((d) => `<path d="${d}"/>`).join("")}</g>`;

const face = (y: number, scale: number) =>
  `<g transform="translate(50 ${y}) scale(${scale})">` +
  `<g fill="${INK}"><circle cx="-13" cy="0" r="6"/><circle cx="13" cy="0" r="6"/>` +
  `<path d="M-14 13c5 15 23 15 28 0Z" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>` +
  `<g fill="${CREAM}"><circle cx="-11" cy="-2" r="1.9"/><circle cx="15" cy="-2" r="1.9"/></g></g>`;

const card = (x: number, turn: number, paint: string) =>
  `<rect x="${x - 11}" y="12" width="22" height="28" rx="6" fill="${paint}" transform="rotate(${turn} ${x} 26)"/>`;

/** The logo: round enough to stand in for an O. */
export const OCTOPUS =
  mirrored(arms(11, "M22 60C18 76 12 82 6 78", "M36 68C36 84 30 92 22 91")) +
  arms(11, "M50 70V90") +
  `<ellipse cx="50" cy="40" rx="36" ry="35" fill="${CANDY}"/>` +
  face(38, 1.15);

/** The mascot, holding two flashcards. For larger sizes only. */
export const OCTOPUS_WITH_CARDS =
  mirrored(arms(10, "M26 58C12 60 6 50 11 38", "M31 66C30 80 24 88 14 86", "M43 68C43 82 41 90 35 93")) +
  card(13, -16, LEMON) +
  card(87, 16, LEAF) +
  `<path d="M50 9C70 9 80 23 80 42C80 60 72 74 50 74S20 60 20 42C20 23 30 9 50 9Z" fill="${CANDY}"/>` +
  face(43, 1);
