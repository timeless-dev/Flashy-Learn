// Drawings for the Japanese page. Decorative, like all art here.
import { CANDY, CREAM, INK, LEAF, LEMON, Svg, TANGERINE, TOMATO, type ArtProps } from "./kit";

/** Salmon nigiri tied with a strip of seaweed. */
export function Sushi({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 220 160" className={className}>
      <path d="M22 104c0-16 12-24 30-24h118c18 0 30 8 30 24v12c0 22-16 32-38 32H60c-22 0-38-10-38-32Z" fill="#fffdf6" />
      <path d="M44 122l7 4M70 134l8-1M166 126l7-4M148 136l-8-2M184 110l3 6M36 104l-4 6" stroke="#eadfbe" strokeWidth="5" strokeLinecap="round" />
      <path d="M10 92C8 50 44 18 112 18s104 30 100 72c-1 12-14 16-26 10-20-9-46-13-76-13s-54 5-74 14c-12 6-25 3-26-9Z" fill={TANGERINE} />
      <path d="M50 88c0-22 8-40 22-54M92 80c-2-22 4-40 14-55M152 82c4-18 0-38-12-54M186 90c4-16 0-30-10-44" stroke={CREAM} strokeWidth="7" strokeLinecap="round" />
      <path d="M96 17h34l4 131H92Z" fill={INK} />
      <path d="M104 40v28M104 82v10" stroke={LEAF} strokeWidth="5" strokeLinecap="round" />
    </Svg>
  );
}

/** Mount Fuji in front of the morning sun. */
export function Fuji({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 220 170" className={className}>
      <circle cx="152" cy="60" r="46" fill={TOMATO} />
      <path d="M4 160c36-22 62-66 78-106 4-10 12-14 28-14s24 4 28 14c16 40 42 84 78 106 4 3 2 8-3 8H7c-5 0-7-5-3-8Z" fill="#3a7bd5" />
      <path d="M82 54c4-10 12-14 28-14s24 4 28 14c5 13 11 26 18 39-8 3-14-6-20-12-5 8-9 18-16 18-6 0-8-12-14-14-6 4-10 16-17 15-6-1-8-12-12-17-5 6-10 12-13 9 7-12 13-25 18-38Z" fill={CREAM} />
      <path d="M18 146c12 8 24 8 34 0 10 8 24 8 34 0 10 8 24 8 34 0" stroke={CREAM} strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
    </Svg>
  );
}

const petals = [0, 72, 144, 216, 288];

/** One big cherry blossom and a loose petal. */
export function Sakura({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 190 180" className={className}>
      <g transform="translate(-4 0)">
        {petals.map((a) => (
          <path key={a} d="M92 88C60 74 52 36 74 14c5-5 10-2 13 4 2 4 8 4 10 0 3-6 8-9 13-4 22 22 14 60-18 74Z" fill="#ffc7e3" transform={`rotate(${a} 92 88)`} />
        ))}
        {petals.map((a) => (
          <path key={a} d="M92 84V52" stroke={TOMATO} strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 92 88)`} />
        ))}
        {petals.map((a) => (
          <circle key={a} cx="92" cy="48" r="6" fill={LEMON} transform={`rotate(${a} 92 88)`} />
        ))}
        <circle cx="92" cy="88" r="13" fill={TOMATO} />
      </g>
      <path d="M150 172c-12-6-14-20-6-30 3-3 6-1 7 2 1 2 4 2 5 0 2-3 5-4 7-1 7 11 1 25-13 29Z" fill={CANDY} />
    </Svg>
  );
}

/** Folded paper crane. */
export function PaperCrane({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 230 170" className={className}>
      {/* tail and neck */}
      <path d="M86 112 6 72l66 62Z" fill="#c9320a" />
      <path d="M140 112l56-78 26 20-20-2-46 82Z" fill="#c9320a" />
      <path d="M196 34l30 22-24-4Z" fill={LEMON} />
      {/* far wing, body, near wing */}
      <path d="M112 116 146 6l14 112Z" fill={CANDY} />
      <path d="M68 116h98l-48 42Z" fill={TOMATO} />
      <path d="M118 158 166 116l-44 8Z" fill="#c9320a" />
      <path d="M118 122 60 4l12 112Z" fill={CREAM} />
      <path d="M118 122 60 4l34 114Z" fill={LEMON} />
      <path d="M72 116l46 6 48-6-50 20Z" fill="#ff6f40" />
    </Svg>
  );
}

/** Cat with one paw up, the kind that calls in luck. */
export function LuckyCat({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 190 200" className={className}>
      <path d="M38 66 32 18c-1-8 6-11 12-6l30 24ZM152 66l6-48c1-8-6-11-12-6l-30 24Z" fill="#fffdf6" />
      <path d="M46 48l-3-18 14 12ZM144 48l3-18-14 12Z" fill={CANDY} />
      <path d="M48 116h94c14 18 20 38 18 58-1 12-8 20-22 20H52c-14 0-21-8-22-20-2-20 4-40 18-58Z" fill="#fffdf6" />
      <path d="M95 30c42 0 66 20 66 50s-26 48-66 48-66-18-66-48 24-50 66-50Z" fill="#fffdf6" />
      {/* raised paw */}
      <path d="M150 134c-8-16-4-38 0-56 3-13 30-13 31 2 1 20-4 44-15 62Z" fill="#fffdf6" stroke={INK} strokeWidth="5" />
      <path d="M160 84v10M171 84v10" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* face */}
      <path d="M58 78c5-9 17-9 22 0M110 78c5-9 17-9 22 0" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M88 90h14l-7 8Z" fill={TOMATO} />
      <path d="M95 98c-3 9-15 9-18 2m18-2c3 9 15 9 18 2" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M22 84l20 4M22 100l20-3M168 100l-20-3" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* collar, bell, coin */}
      <path d="M46 122c30 14 68 14 98 0" stroke={TOMATO} strokeWidth="13" strokeLinecap="round" />
      <circle cx="95" cy="136" r="11" fill={LEMON} />
      <path d="M95 136v8" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="82" cy="172" rx="25" ry="17" fill={TANGERINE} />
      <path d="M68 165h28M68 172h28M68 179h28" stroke="#c96f00" strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}
