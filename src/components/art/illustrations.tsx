// Flat, cut-paper illustrations drawn for Flashy. All are decorative: give the
// parent the accessible name.
type ArtProps = { className?: string };

const INK = "#1c1210";
const CREAM = "#fff6dc";
const TOMATO = "#f8410f";
const CANDY = "#fb9bd0";
const LEAF = "#2fb65a";
const TANGERINE = "#ff9500";
const LEMON = "#f7dc2a";

function Svg({ viewBox, className, children }: ArtProps & { viewBox: string; children: React.ReactNode }) {
  return (
    <svg viewBox={viewBox} className={className} fill="none" aria-hidden focusable="false">
      {children}
    </svg>
  );
}

/** Goggle-eyed tiger, after the friendly ones in Korean folk painting (minhwa). */
export function Tiger({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 200 190" className={className}>
      {/* ears */}
      <path d="M22 62C10 38 18 14 38 12c18-2 32 10 36 26Z" fill={TANGERINE} />
      <path d="M178 62c12-24 4-48-16-50-18-2-32 10-36 26Z" fill={TANGERINE} />
      <path d="M33 50c-6-13-2-26 8-27 9-1 17 6 19 15Z" fill={CANDY} />
      <path d="M167 50c6-13 2-26-8-27-9-1-17 6-19 15Z" fill={CANDY} />
      {/* head */}
      <path d="M100 22c48 0 82 28 84 70 2 48-36 80-84 80s-86-32-84-80c2-42 36-70 84-70Z" fill={TANGERINE} />
      {/* forehead stripes: the character 王 worn by folk tigers */}
      <path d="M78 34h44M84 48h32M80 62h40M100 32v31" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      {/* cheek stripes */}
      <path d="M18 92l26 6M17 112l24-1M24 132l22-8M182 92l-26 6M183 112l-24-1M176 132l-22-8" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      {/* muzzle */}
      <path d="M100 106c26 0 44 13 44 32s-18 32-44 32-44-13-44-32 18-32 44-32Z" fill={CREAM} />
      {/* eyes, looking different ways */}
      <circle cx="68" cy="88" r="20" fill={CREAM} />
      <circle cx="132" cy="88" r="20" fill={CREAM} />
      <circle cx="68" cy="88" r="14" fill={LEMON} />
      <circle cx="132" cy="88" r="14" fill={LEMON} />
      <circle cx="73" cy="91" r="7" fill={INK} />
      <circle cx="126" cy="85" r="7" fill={INK} />
      {/* nose, mouth, whisker dots */}
      <path d="M86 112c0-6 28-6 28 0 0 7-8 13-14 13s-14-6-14-13Z" fill={TOMATO} />
      <path d="M100 125v10m0 0c-4 9-18 10-23 2m23-2c4 9 18 10 23 2" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M92 143h16c0 12-16 12-16 0Z" fill={CANDY} />
      <g fill={INK}>
        <circle cx="72" cy="126" r="2.6" />
        <circle cx="66" cy="135" r="2.6" />
        <circle cx="128" cy="126" r="2.6" />
        <circle cx="134" cy="135" r="2.6" />
      </g>
    </Svg>
  );
}

/** Stone bowl of bibimbap with an egg on top. */
export function Bibimbap({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 220 180" className={className}>
      {/* chopsticks */}
      <path d="M150 14 118 88M172 20l-42 66" stroke={TOMATO} strokeWidth="8" strokeLinecap="round" />
      <path d="M150 14l-6 14M172 20l-8 13" stroke={LEMON} strokeWidth="8" strokeLinecap="round" />
      {/* bowl */}
      <path d="M10 84h200c0 52-38 90-100 90S10 136 10 84Z" fill={INK} />
      <path d="M36 116c10 26 32 40 60 44" stroke={CREAM} strokeOpacity=".28" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="110" cy="84" rx="100" ry="34" fill="#3a2a25" />
      <ellipse cx="110" cy="82" rx="88" ry="27" fill={CREAM} />
      {/* toppings, arranged like the slices of a clock */}
      <path d="M110 82 28 74c4-10 18-15 36-18Z" fill={TANGERINE} />
      <path d="M110 82 64 56c14-3 30-4 48-3Z" fill={LEAF} />
      <path d="M110 82l2-29c18 0 36 3 48 7Z" fill="#8a4b2a" />
      <path d="M110 82l50-22c18 5 34 11 36 20Z" fill={LEMON} />
      <path d="M110 82l86-2c0 10-14 17-32 22Z" fill={CANDY} />
      <path d="M110 82l54 20c-16 4-34 6-54 6Z" fill={LEAF} />
      <path d="M110 82v26c-20 0-40-3-54-8Z" fill="#8a4b2a" />
      <path d="M110 82 56 100c-18-5-30-13-28-26Z" fill={TOMATO} />
      {/* egg */}
      <path d="M78 80c0-12 16-18 32-17 18 1 34 5 33 17-1 13-18 17-34 17-18 0-31-5-31-17Z" fill="#fffdf6" />
      <ellipse cx="110" cy="78" rx="15" ry="9.5" fill={TANGERINE} />
      <ellipse cx="105" cy="75" rx="5" ry="2.6" fill={LEMON} />
    </Svg>
  );
}

/** Two slices of gimbap. */
export function Gimbap({ className }: ArtProps) {
  const slice = (
    <>
      <circle cx="60" cy="60" r="56" fill={INK} />
      <circle cx="60" cy="60" r="47" fill="#fffdf6" />
      <g fill="#eadfbe">
        <ellipse cx="32" cy="40" rx="5" ry="3" transform="rotate(-40 32 40)" />
        <ellipse cx="60" cy="22" rx="5" ry="3" />
        <ellipse cx="90" cy="40" rx="5" ry="3" transform="rotate(40 90 40)" />
        <ellipse cx="96" cy="68" rx="5" ry="3" transform="rotate(80 96 68)" />
        <ellipse cx="26" cy="72" rx="5" ry="3" transform="rotate(70 26 72)" />
        <ellipse cx="46" cy="97" rx="5" ry="3" transform="rotate(20 46 97)" />
        <ellipse cx="78" cy="96" rx="5" ry="3" transform="rotate(-20 78 96)" />
      </g>
      <rect x="38" y="36" width="22" height="20" rx="5" fill={LEMON} />
      <rect x="63" y="36" width="20" height="20" rx="5" fill={TANGERINE} />
      <circle cx="46" cy="72" r="12" fill={CANDY} />
      <path d="M62 62c12-6 24 0 23 11-1 10-13 14-21 9-7-5-10-16-2-20Z" fill={LEAF} />
      <path d="M66 74c6-6 12-6 15-3" stroke="#1d8a40" strokeWidth="4" strokeLinecap="round" />
    </>
  );
  return (
    <Svg viewBox="0 0 210 150" className={className}>
      <g transform="translate(92 4) rotate(12 60 60)">{slice}</g>
      <g transform="translate(6 26) rotate(-10 60 60)">{slice}</g>
    </Svg>
  );
}

/** Ripe persimmon (감). */
export function Persimmon({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 180 160" className={className}>
      <path d="M90 40c44-14 80 8 82 48 2 42-36 66-82 66S6 130 8 88c2-40 38-62 82-48Z" fill={TANGERINE} />
      <path d="M26 96c-2-22 8-36 24-42" stroke={LEMON} strokeWidth="9" strokeLinecap="round" />
      <path d="M90 52C70 60 46 54 40 36c18-6 36-4 44 4-6-12 0-24 6-32 6 8 12 20 6 32 8-8 26-10 44-4-6 18-30 24-50 16Z" fill={LEAF} />
      <path d="M90 14V2" stroke={INK} strokeWidth="9" strokeLinecap="round" />
    </Svg>
  );
}

/** Magpie (까치): in Korean stories it brings good news. */
export function Magpie({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 220 170" className={className}>
      {/* tail */}
      <path d="M78 104 6 146c-4 4 0 10 6 9l82-22Z" fill={INK} />
      <path d="M80 116 28 142" stroke="#3a7bd5" strokeWidth="6" strokeLinecap="round" />
      {/* legs */}
      <path d="M116 138v24m0 0-10 2m10-2 10 2M136 136v26m0 0-10 2m10-2 10 2" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* body and head */}
      <path d="M176 44c18 2 22 22 10 36-6 34-32 62-70 62-30 0-48-14-44-32 4-20 30-26 50-44 14-12 18-26 54-22Z" fill={INK} />
      <circle cx="164" cy="50" r="28" fill={INK} />
      {/* belly */}
      <path d="M168 88c-6 26-26 46-50 46-14 0-22-6-22-13 28 2 52-10 72-33Z" fill={CREAM} />
      {/* wing */}
      <path d="M144 78c-10 28-34 40-66 38 6-18 26-22 40-34 8-6 18-10 26-4Z" fill="#3a7bd5" />
      <path d="M130 86c-8 14-22 22-38 24" stroke={CREAM} strokeWidth="6" strokeLinecap="round" />
      {/* face */}
      <path d="M188 42l28 10-28 10Z" fill={TANGERINE} />
      <circle cx="170" cy="45" r="7" fill={CREAM} />
      <circle cx="172" cy="45" r="3.4" fill={INK} />
    </Svg>
  );
}

/** The rabbit Koreans see in the moon, pounding rice cakes. */
export function MoonRabbit({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 200 200" className={className}>
      <circle cx="100" cy="100" r="96" fill={LEMON} />
      <circle cx="46" cy="58" r="10" fill="#ecc91a" />
      <circle cx="154" cy="142" r="13" fill="#ecc91a" />
      <circle cx="160" cy="66" r="6" fill="#ecc91a" />
      {/* ears */}
      <path d="M80 72C66 44 66 18 78 16c12-1 18 24 18 50Z" fill={CREAM} />
      <path d="M104 66c2-28 12-50 24-47 12 4 6 32-8 56Z" fill={CREAM} />
      <path d="M83 62c-6-16-7-30-3-32 5 0 8 16 8 30ZM110 60c2-16 8-29 13-28 4 3 0 18-7 31Z" fill={CANDY} />
      {/* body */}
      <path d="M62 176c-4-34 10-54 38-54s42 20 38 54c-22 14-54 14-76 0Z" fill={CREAM} />
      <circle cx="100" cy="94" r="36" fill={CREAM} />
      {/* face */}
      <circle cx="88" cy="90" r="4.6" fill={INK} />
      <circle cx="113" cy="90" r="4.6" fill={INK} />
      <path d="M96 100h9l-4.500 5Z" fill={TOMATO} />
      <path d="M100.500 105c-2 6-9 6-11 2m11-2c2 6 9 6 11 2" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="78" cy="102" r="6" fill={CANDY} />
      <circle cx="123" cy="102" r="6" fill={CANDY} />
      {/* mallet */}
      <path d="M130 146 158 112" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <rect x="140" y="90" width="42" height="24" rx="8" transform="rotate(38 161 102)" fill={TOMATO} />
      <path d="M112 150c10 2 16-2 22-9" stroke={INK} strokeOpacity=".16" strokeWidth="19" strokeLinecap="round" />
      <path d="M112 149c10 2 16-2 22-9" stroke={CREAM} strokeWidth="15" strokeLinecap="round" />
    </Svg>
  );
}

/** Rice ball with a face. Stands for Japanese. */
export function Onigiri({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 200 190" className={className}>
      <path d="M100 12c17 0 28 9 37 25l46 84c15 29 0 57-32 57H49c-32 0-47-28-32-57l46-84c9-16 20-25 37-25Z" fill={CREAM} />
      {/* seaweed */}
      <path d="M66 128c0-5 4-8 8-8h52c4 0 8 3 8 8v50H66Z" fill={INK} />
      <path d="M78 134v32" stroke={LEAF} strokeWidth="5" strokeLinecap="round" />
      {/* face */}
      <circle cx="74" cy="82" r="8" fill={INK} />
      <circle cx="126" cy="82" r="8" fill={INK} />
      <circle cx="77" cy="79" r="2.6" fill={CREAM} />
      <circle cx="129" cy="79" r="2.6" fill={CREAM} />
      <path d="M88 92c2 10 22 10 24 0Z" fill={TOMATO} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <ellipse cx="56" cy="99" rx="10" ry="7" fill={TANGERINE} />
      <ellipse cx="144" cy="99" rx="10" ry="7" fill={TANGERINE} />
      {/* a few grains */}
      <path d="M96 32l7 3M80 50l-4 6M121 48l5 5M38 142l7 2M158 146l6-4M160 122l3 6" stroke="#e8d9ac" strokeWidth="5" strokeLinecap="round" />
    </Svg>
  );
}

/** Panda with a bamboo leaf. Stands for Chinese. */
export function Panda({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 200 190" className={className}>
      <circle cx="40" cy="44" r="27" fill={INK} />
      <circle cx="160" cy="44" r="27" fill={INK} />
      <path d="M100 20c50 0 86 32 86 78s-36 80-86 80-86-34-86-80 36-78 86-78Z" fill={CREAM} />
      <ellipse cx="62" cy="96" rx="21" ry="28" transform="rotate(28 62 96)" fill={INK} />
      <ellipse cx="138" cy="96" rx="21" ry="28" transform="rotate(-28 138 96)" fill={INK} />
      <circle cx="68" cy="90" r="11" fill={CREAM} />
      <circle cx="132" cy="90" r="11" fill={CREAM} />
      <circle cx="71" cy="92" r="6" fill={INK} />
      <circle cx="129" cy="88" r="6" fill={INK} />
      <path d="M87 117c0-6 26-6 26 0 0 7-7 12-13 12s-13-5-13-12Z" fill={INK} />
      <path d="M100 128v8m0 0c-4 8-16 9-21 2m21-2c4 8 16 9 21 2" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="42" cy="130" rx="11" ry="8" fill={CANDY} />
      <ellipse cx="158" cy="130" rx="11" ry="8" fill={CANDY} />
      {/* bamboo */}
      <path d="M112 142l62 26" stroke={LEAF} strokeWidth="8" strokeLinecap="round" />
      <path d="M146 152c4-18 22-24 38-20-4 16-20 26-38 20ZM150 160c12 2 18 14 14 28-14-2-22-14-14-28Z" fill={LEAF} />
    </Svg>
  );
}

const rays = Array.from({ length: 12 }, (_, i) => i * 30);

/** Smiling sun. Stands for Spanish. */
export function Sun({ className }: ArtProps) {
  return (
    <Svg viewBox="0 0 200 190" className={className}>
      {rays.map((a, i) => (
        <path
          key={a}
          d={i % 2 ? "M88 38c4-10 6-18 12-27 6 9 8 17 12 27Z" : "M84 40c10-8-2-20 14-36 4 14 20 18 16 36Z"}
          fill={i % 2 ? TOMATO : TANGERINE}
          transform={`rotate(${a} 100 97)`}
        />
      ))}
      <circle cx="100" cy="97" r="63" fill={LEMON} />
      <path d="M66 88c4-10 18-10 22 0M112 88c4-10 18-10 22 0" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M66 74c6-6 14-8 21-5M134 74c-6-6-14-8-21-5" stroke={TANGERINE} strokeWidth="5" strokeLinecap="round" />
      <path d="M100 90c-2 8-6 12-6 16 2 4 8 4 12 1" stroke={TANGERINE} strokeWidth="6" strokeLinecap="round" />
      <path d="M78 119c10 17 34 17 44 0Z" fill={TOMATO} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="59" cy="109" r="9" fill={CANDY} />
      <circle cx="141" cy="109" r="9" fill={CANDY} />
    </Svg>
  );
}
