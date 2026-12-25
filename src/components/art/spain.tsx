// Drawings for the Spanish page. Decorative, like all art here.
import { CANDY, CREAM, INK, LEAF, LEMON, Svg, TANGERINE, TOMATO, type ArtProps } from "./kit";

/** A well-filled taco. */
export function Taco({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 230 160" className={className}>
      <path d="M30 96C32 48 70 12 124 12s88 36 92 84Z" fill="#d98200" />
      {/* filling */}
      <path d="M26 92c-6-14 6-22 14-18-2-16 14-24 24-16 0-16 18-22 28-12 6-14 26-14 32 0 10-8 26-4 28 10 12-6 26 4 24 16 12-2 20 12 12 22Z" fill={LEAF} />
      <circle cx="74" cy="60" r="15" fill={TOMATO} />
      <circle cx="124" cy="50" r="15" fill={TOMATO} />
      <circle cx="168" cy="70" r="14" fill={TOMATO} />
      <circle cx="74" cy="60" r="6" fill="#ff9f75" />
      <circle cx="124" cy="50" r="6" fill="#ff9f75" />
      <circle cx="168" cy="70" r="6" fill="#ff9f75" />
      <path d="M94 62l12-10M146 66l10-12M46 82l10-10" stroke={LEMON} strokeWidth="8" strokeLinecap="round" />
      {/* front shell */}
      <path d="M8 148C8 96 48 62 104 62s98 34 98 86c0 6-4 8-10 8H18c-6 0-10-2-10-8Z" fill={LEMON} />
      <path d="M36 128l6-7M64 104l7-6M66 138l6-5M104 88l8-1M102 120l7-5M138 104l6 5M140 138l6-6M170 128l5 6M160 100l3 2" stroke={TANGERINE} strokeWidth="7" strokeLinecap="round" />
    </Svg>
  );
}

/** Spanish guitar. */
export function Guitar({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 220 200" className={className}>
      <g transform="translate(-10 18) scale(.92) rotate(42 110 100)">
        <path d="M97 92 99-26h22l2 118Z" fill={INK} />
        <path d="M94-46h32l-4 24h-24Z" fill="#8a4b2a" />
        <path d="M90-40h-8M90-30h-8M130-40h8M130-30h8" stroke={LEMON} strokeWidth="7" strokeLinecap="round" />
        <path d="M110 74c30-2 44 14 42 32-1 10-8 14-8 22s16 14 16 36c0 26-20 40-50 40s-50-14-50-40c0-22 16-28 16-36s-7-12-8-22c-2-18 12-34 42-32Z" fill={TANGERINE} />
        <circle cx="110" cy="122" r="17" fill={INK} />
        <circle cx="110" cy="122" r="22" stroke={LEMON} strokeWidth="5" />
        <rect x="88" y="164" width="44" height="11" rx="4" fill={INK} />
        <path d="M104-20v186M110-20v186M116-20v186" stroke={CREAM} strokeWidth="2.4" />
      </g>
    </Svg>
  );
}

/** Cactus in a pot, in flower. */
export function Cactus({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 180 200" className={className}>
      <path d="M66 150V44c0-32 48-32 48 0v106Z" fill={LEAF} />
      <path d="M72 116H50c-22 0-32-12-32-30V72c0-15 24-15 24 0v10c0 6 3 9 9 9h21ZM108 100h18c6 0 9-3 9-9V74c0-15 24-15 24 0v20c0 20-12 31-32 31h-19Z" fill={LEAF} />
      <path d="M80 50v10M80 78v10M80 106v10M98 62v10M98 92v10M98 120v10M30 80v8M147 84v8" stroke={LEMON} strokeWidth="5" strokeLinecap="round" />
      <path d="M90 26C76 24 72 10 80 4c5 2 8 5 10 9 2-4 5-7 10-9 8 6 4 20-10 22Z" fill={CANDY} />
      <circle cx="90" cy="18" r="5" fill={LEMON} />
      <circle cx="147" cy="60" r="8" fill={CANDY} />
      <path d="M44 148h92l-9 44c-1 4-4 6-8 6H61c-4 0-7-2-8-6Z" fill={TOMATO} />
      <rect x="36" y="138" width="108" height="20" rx="8" fill="#ff6f40" />
      <path d="M56 172l9 9 9-9 9 9 9-9 9 9 9-9 9 9" stroke={LEMON} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Parrot who has a lot to say. */
export function Parrot({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 190 220" className={className}>
      {/* tail */}
      <path d="M66 150 34 210c-2 6 6 10 10 6l44-52Z" fill="#3a7bd5" />
      <path d="M80 158 62 214c-1 6 7 8 10 3l28-52Z" fill={LEMON} />
      {/* body */}
      <path d="M104 10c34 0 52 24 52 54 0 20-6 34-8 54-4 34-26 54-54 54-30 0-46-22-42-52 4-34 8-50 10-66 4-28 16-44 42-44Z" fill={LEAF} />
      <path d="M124 66c16 8 20 26 18 48-3 30-22 48-46 48-6 0-12-1-16-4 34-14 44-48 44-92Z" fill={LEMON} />
      {/* wing */}
      <path d="M60 80c22 2 36 20 34 46-1 16-10 32-24 40-16-14-24-52-10-86Z" fill="#3a7bd5" />
      <path d="M66 100c10 4 16 12 16 24M62 122c8 2 12 8 12 18" stroke={CREAM} strokeWidth="6" strokeLinecap="round" />
      {/* face */}
      <circle cx="122" cy="48" r="20" fill={CREAM} />
      <circle cx="126" cy="50" r="9" fill={INK} />
      <circle cx="129" cy="46" r="3" fill={CREAM} />
      <path d="M144 40c22-4 38 12 34 34-1 7-6 8-10 3-6-8-14-11-26-11Z" fill={TANGERINE} />
      <path d="M142 70c10-1 17 2 21 9-6 8-18 6-22-1Z" fill={INK} />
      <path d="M92 14C84 4 72 4 66 12c8 0 12 4 16 10Z" fill={TOMATO} />
      {/* feet on a branch */}
      <path d="M40 180h132" stroke="#8a4b2a" strokeWidth="13" strokeLinecap="round" />
      <path d="M96 168v16M110 168v16M124 164v18" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    </Svg>
  );
}
