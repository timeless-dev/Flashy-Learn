// Drawings for the German page. Decorative, like all art here.
import { CANDY, CREAM, INK, LEAF, LEMON, Svg, TANGERINE, TOMATO, type ArtProps } from "./kit";

export const CRUST = "#b5651d";

/** Pretzel with a face. Stands for German. */
export function Pretzel({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 210 190" className={className}>
      <path
        d="M70 168C36 128 14 104 16 66 18 34 44 18 68 24c22 6 34 26 37 46 3-20 15-40 37-46 24-6 50 10 52 42 2 38-20 62-54 102"
        stroke={CRUST}
        strokeWidth="27"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M46 150c30-8 48-34 59-80 11 46 29 72 59 80" stroke={CRUST} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 54c5-16 17-24 32-24M150 31c16-2 30 8 35 22" stroke="#dd9040" strokeWidth="7" strokeLinecap="round" />
      {/* salt */}
      <path d="M24 88l5 6M40 118l7 1M186 90l-5 5M168 116l-6 4M82 40l6 4M126 42l5-5M66 142l6-3M142 138l5 5M60 164l6 3" stroke="#fffdf6" strokeWidth="7" strokeLinecap="round" />
      {/* face, at the crossing */}
      <circle cx="105" cy="98" r="35" fill={CRUST} />
      <g className="mascot-eyes">
        <circle cx="92" cy="92" r="7" fill={INK} />
        <circle cx="118" cy="92" r="7" fill={INK} />
        <circle cx="94.500" cy="89.500" r="2.300" fill={CREAM} />
        <circle cx="120.500" cy="89.500" r="2.300" fill={CREAM} />
      </g>
      <path d="M94 104c3 11 19 11 22 0Z" fill={TOMATO} stroke={INK} strokeWidth="4.500" strokeLinejoin="round" />
      <circle cx="80" cy="105" r="6" fill={TANGERINE} />
      <circle cx="130" cy="105" r="6" fill={TANGERINE} />
    </Svg>
  );
}

const spikes = Array.from({ length: 11 }, (_, i) => -104 + i * 17);

/** Hedgehog carrying an apple. */
export function Hedgehog({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 230 170" className={className}>
      {spikes.map((a) => (
        <path key={a} d="M84 40 96 2l12 38Z" fill={INK} transform={`rotate(${a} 96 106)`} />
      ))}
      <path d="M96 36c44 0 74 30 74 72v42H30c-6-10-10-26-10-42 0-42 32-72 76-72Z" fill="#5b3a29" />
      <path d="M52 78l8 10M84 62l6 12M118 64l-2 13M54 116l10 6M88 100l7 10M120 104l0 12M78 132l10 4" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M150 74c26-2 40 18 52 40 6 10 20 14 18 22-3 12-30 16-54 16h-28c-12-32-10-72 12-78Z" fill="#ffd9a8" />
      <circle cx="172" cy="106" r="8" fill={INK} />
      <circle cx="175" cy="103" r="2.600" fill={CREAM} />
      <circle cx="218" cy="134" r="9" fill={INK} />
      <path d="M182 134c5 6 13 6 18 2" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="162" cy="126" r="8" fill={CANDY} />
      <circle cx="146" cy="80" r="11" fill="#5b3a29" />
      <path d="M58 156h22M136 156h22" stroke="#ffd9a8" strokeWidth="13" strokeLinecap="round" />
      <path d="M66 14c14-8 28 0 28 14s-12 24-24 24-26-8-26-22 12-20 22-16Z" fill={TOMATO} />
      <path d="M68 14c0-6 2-10 6-13" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </Svg>
  );
}

/** Red toadstool, a German lucky charm. */
export function Toadstool({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 190 190" className={className}>
      <path d="M68 96h54c-2 28 2 50 14 74 3 7-1 12-8 12H62c-7 0-11-5-8-12 12-24 16-46 14-74Z" fill="#fffdf6" />
      <path d="M62 104c20 12 46 12 66 0l4 22c-8-2-12 4-18 4-7 0-10-5-18-5s-12 5-19 5c-6 0-10-6-19-4Z" fill="#e3d3a0" />
      <path d="M95 10c50 0 86 34 88 76 0 14-10 20-24 20H31c-14 0-24-6-24-20 2-42 38-76 88-76Z" fill={TOMATO} />
      <ellipse cx="62" cy="48" rx="17" ry="14" fill="#fffdf6" />
      <ellipse cx="118" cy="34" rx="13" ry="10" fill="#fffdf6" />
      <ellipse cx="104" cy="74" rx="19" ry="14" fill="#fffdf6" />
      <ellipse cx="156" cy="70" rx="13" ry="15" fill="#fffdf6" />
      <ellipse cx="30" cy="84" rx="11" ry="10" fill="#fffdf6" />
      <path d="M24 182c0-14 4-22 10-30 2 10 6 14 8 30M150 182c2-16 8-22 14-28 0 12 4 18 4 28" fill={LEAF} />
    </Svg>
  );
}

/** Garden gnome. */
export function Gnome({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 170 210" className={className}>
      <path d="M26 128h118c12 22 16 44 12 66-1 7-5 10-12 10H26c-7 0-11-3-12-10-4-22 0-44 12-66Z" fill="#3a7bd5" />
      <path d="M22 176h126" stroke={INK} strokeWidth="12" />
      <rect x="72" y="166" width="26" height="20" rx="4" fill={LEMON} />
      <circle cx="85" cy="92" r="42" fill="#ffd9a8" />
      <path d="M36 92c-6 44 16 82 49 82s55-38 49-82c-8 8-18 12-26 8-6 10-40 10-46 0-8 4-18 0-26-8Z" fill="#fffdf6" />
      <path d="M62 128c4 14 12 24 23 30 11-6 19-16 23-30" stroke="#e3d3a0" strokeWidth="5" strokeLinecap="round" />
      <path d="M85 2c16 18 38 48 50 76 3 7-2 11-9 9-26-8-56-8-82 0-7 2-12-2-9-9C47 50 69 20 85 2Z" fill={TOMATO} />
      <circle cx="68" cy="94" r="6" fill={INK} />
      <circle cx="102" cy="94" r="6" fill={INK} />
      <ellipse cx="85" cy="105" rx="13" ry="11" fill={CANDY} />
      <path d="M76 122c4 5 14 5 18 0" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </Svg>
  );
}

/** Dachshund, long as a German noun. */
export function Dachshund({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 330 140" className={className}>
      <path d="M40 74C22 66 12 48 14 30" stroke={CRUST} strokeWidth="11" strokeLinecap="round" />
      <path d="M52 102v26M76 104v24M214 104v24M240 100v28" stroke={CRUST} strokeWidth="17" strokeLinecap="round" />
      <path d="M46 128h14M70 128h14M208 128h14M234 128h14" stroke={INK} strokeWidth="11" strokeLinecap="round" />
      <path d="M56 58h160c14-24 30-40 50-42 18-2 30 6 34 16l20 12c8 5 6 16-4 18-14 3-28 4-38 8-8 26-22 42-48 42H64c-22 0-32-10-32-28 0-16 10-26 24-26Z" fill={CRUST} />
      <path d="M76 96c40 8 90 8 134 2" stroke="#dd9040" strokeWidth="8" strokeLinecap="round" />
      {/* ear, eye, nose */}
      <path d="M262 22c-20 2-30 24-28 48 1 10 14 12 20 3 8-13 16-26 20-41Z" fill="#7a3f12" />
      <circle cx="286" cy="36" r="6" fill={INK} />
      <circle cx="288" cy="34" r="2" fill={CREAM} />
      <circle cx="320" cy="47" r="8" fill={INK} />
      <path d="M290 60c8 2 14 1 20-2" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* collar */}
      <path d="M216 62c8 14 20 24 36 30" stroke={TOMATO} strokeWidth="11" strokeLinecap="round" />
      <circle cx="248" cy="98" r="7" fill={LEMON} />
    </Svg>
  );
}
