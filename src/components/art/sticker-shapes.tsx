import { cn } from "@/lib/utils";

// Word stickers: a cut-out shape with a Korean word on it. Shapes are SVG so the
// edges stay crisp when a sticker is rotated or dragged.

type ShapeProps = { children: React.ReactNode; className?: string };

function Shape({ viewBox, path, fill, children, className }: ShapeProps & { viewBox: string; path: React.ReactNode; fill: string }) {
  return (
    <span className={cn("relative grid place-items-center", className)}>
      <svg viewBox={viewBox} className="absolute inset-0 size-full" fill={fill} aria-hidden focusable="false" preserveAspectRatio="none">
        {path}
      </svg>
      <span className="font-display relative leading-none">{children}</span>
    </span>
  );
}

/** Four-petal blossom. */
export function Blossom({ fill = "#ff9500", ...p }: ShapeProps & { fill?: string }) {
  return (
    <Shape
      viewBox="0 0 100 100"
      fill={fill}
      path={
        <>
          <circle cx="29" cy="29" r="28" />
          <circle cx="71" cy="29" r="28" />
          <circle cx="29" cy="71" r="28" />
          <circle cx="71" cy="71" r="28" />
          <rect x="28" y="28" width="44" height="44" />
        </>
      }
      {...p}
    />
  );
}

const burst = (() => {
  const n = 14;
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? 37 : 50;
    const a = (Math.PI * i) / n;
    pts.push(`${(50 + r * Math.sin(a)).toFixed(2)},${(50 - r * Math.cos(a)).toFixed(2)}`);
  }
  return pts.join(" ");
})();

/** Comic-style starburst. */
export function Burst({ fill = "#f7dc2a", ...p }: ShapeProps & { fill?: string }) {
  return (
    <Shape viewBox="0 0 100 100" fill={fill} path={<polygon points={burst} stroke={fill} strokeWidth="3" strokeLinejoin="round" />} {...p} />
  );
}

export function Heart({ fill = "#e4261c", ...p }: ShapeProps & { fill?: string }) {
  return (
    <Shape
      viewBox="0 0 100 92"
      fill={fill}
      path={<path d="M50 91C18 68 1 50 1 29 1 12 13 1 27 1c10 0 19 6 23 15C54 7 63 1 73 1c14 0 26 11 26 28 0 21-17 39-49 62Z" />}
      {...p}
    />
  );
}

export function Bubble({ fill = "#fff6dc", ...p }: ShapeProps & { fill?: string }) {
  return (
    <Shape
      viewBox="0 0 120 92"
      fill={fill}
      path={<path d="M60 1c34 0 59 15 59 37S94 75 60 75c-5 0-10 0-15-1L20 91l4-23C10 61 1 51 1 38 1 16 26 1 60 1Z" />}
      {...p}
    />
  );
}

/** One circle per syllable. */
export function Dots({ text, className, dotClassName = "bg-[#e4261c] text-cream" }: { text: string; className?: string; dotClassName?: string }) {
  return (
    <span className={cn("flex", className)}>
      {Array.from(text).map((ch, i) => (
        <span key={i} className={cn("font-display -ml-[0.12em] grid size-[1.9em] place-items-center rounded-full leading-none first:ml-0", dotClassName)}>
          {ch}
        </span>
      ))}
    </span>
  );
}

/** A phrase cut into a wobbly stack of pills. */
export function PillStack({ lines, className, pillClassName = "bg-leaf text-ink" }: { lines: string[]; className?: string; pillClassName?: string }) {
  const nudge = ["-translate-x-1 -rotate-2", "translate-x-1 rotate-1", "-translate-x-0.5 -rotate-1"];
  return (
    <span className={cn("flex flex-col items-center", className)}>
      {lines.map((l, i) => (
        <span key={i} className={cn("font-display -mt-[0.18em] rounded-full px-[1em] py-[0.42em] leading-none first:mt-0", nudge[i % nudge.length], pillClassName)}>
          {l}
        </span>
      ))}
    </span>
  );
}
