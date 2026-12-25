// Drawings for the Chinese page. Decorative, like all art here.
import { CANDY, CREAM, INK, LEAF, LEMON, Svg, TANGERINE, TOMATO, type ArtProps } from "./kit";

/** Three dumplings on a plate. */
export function Dumplings({ className }: ArtProps) {
  const one = (
    <>
      <path d="M4 58C2 46 12 40 20 44 26 22 44 8 66 8s40 14 46 36c8-4 18 2 16 14-2 14-22 24-62 24S6 72 4 58Z" fill="#fffdf6" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M28 42c6 2 10 8 10 14M46 30c5 4 8 12 7 19M66 26v20M86 30c-5 4-8 12-7 19M104 42c-6 2-10 8-10 14" stroke="#d9c48a" strokeWidth="6" strokeLinecap="round" />
    </>
  );
  return (
    <Svg viewBox="0 0 230 170" className={className}>
      <ellipse cx="115" cy="132" rx="110" ry="34" fill={TOMATO} />
      <ellipse cx="115" cy="126" rx="92" ry="25" fill="#c9320a" />
      <g transform="translate(50 2) scale(.96)">{one}</g>
      <g transform="translate(0 52) scale(.9) rotate(-5 66 40)">{one}</g>
      <g transform="translate(110 54) scale(.9) rotate(6 66 40)">{one}</g>
    </Svg>
  );
}

/** Lidded tea bowl with steam. */
export function TeaBowl({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 200 190" className={className}>
      <path d="M74 52c-12-12 10-20 0-34M102 46c-12-14 10-22 0-38M130 52c-12-12 10-20 0-34" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="100" cy="166" rx="92" ry="18" fill={TANGERINE} />
      <path d="M20 74h160c0 50-28 90-80 90s-80-40-80-90Z" fill="#fffdf6" />
      <ellipse cx="100" cy="74" rx="80" ry="20" fill="#e3d3a0" />
      <ellipse cx="100" cy="76" rx="68" ry="14" fill={LEAF} />
      <path d="M78 74c10-8 24-6 30 2-10 6-22 6-30-2Z" fill="#1d8a40" />
      <path d="M52 116c14-14 30-14 40 0 10 14 26 14 40 0M84 142c10-8 22-8 32 0" stroke="#3a7bd5" strokeWidth="7" strokeLinecap="round" />
    </Svg>
  );
}

/** Red festival lantern. */
export function Lantern({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 180 210" className={className}>
      <path d="M90 26V4" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M90 34c50 0 82 24 82 56s-32 56-82 56S8 122 8 90s32-56 82-56Z" fill={TOMATO} />
      <path d="M90 36c-20 14-28 32-28 54s8 40 28 54M90 36c20 14 28 32 28 54s-8 40-28 54M52 42C32 56 26 72 26 90s6 34 26 48M128 42c20 14 26 30 26 48s-6 34-26 48" stroke="#c9320a" strokeWidth="6" strokeLinecap="round" />
      <rect x="54" y="22" width="72" height="18" rx="7" fill={LEMON} />
      <rect x="54" y="140" width="72" height="18" rx="7" fill={LEMON} />
      <circle cx="90" cy="90" r="25" fill={LEMON} />
      <path d="M90 71l19 19-19 19-19-19Z" fill={TOMATO} />
      <circle cx="90" cy="90" r="6" fill={LEMON} />
      <path d="M74 158v38M90 158v46M106 158v38" stroke={TANGERINE} strokeWidth="7" strokeLinecap="round" />
    </Svg>
  );
}

/** Fancy goldfish, a wish for plenty. */
export function Goldfish({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 240 170" className={className}>
      <path d="M92 84C64 58 30 34 8 40c-10 4-2 20 8 32-14 4-20 16-10 22 6 4 12 4 18 4-10 14-14 34-2 38 24 6 54-20 72-44Z" fill={CANDY} />
      <path d="M84 84C60 66 40 56 24 54M84 88c-24 2-42 4-58 4M86 92c-18 14-34 24-48 30" stroke={TOMATO} strokeWidth="5" strokeLinecap="round" />
      <path d="M124 38c10-24 34-34 52-28 8 3 2 14-2 26Z" fill={CANDY} />
      <path d="M156 26c46 0 76 26 76 60s-32 62-78 62c-42 0-76-26-76-62s34-60 78-60Z" fill={TANGERINE} />
      <path d="M118 62c8 8 8 16 0 24M140 50c8 8 8 16 0 24M140 84c8 8 8 16 0 24M118 98c8 8 8 14 2 22M162 104c8 6 8 14 2 22" stroke={TOMATO} strokeWidth="6" strokeLinecap="round" />
      <path d="M138 132c-6 18-20 30-34 28-8-2 0-18 8-32Z" fill={CANDY} />
      <circle cx="192" cy="72" r="19" fill={CREAM} />
      <circle cx="196" cy="74" r="10" fill={INK} />
      <circle cx="199" cy="70" r="3" fill={CREAM} />
      <path d="M232 98c-8 4-18 4-24-2" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <circle cx="176" cy="100" r="8" fill={CANDY} />
    </Svg>
  );
}
