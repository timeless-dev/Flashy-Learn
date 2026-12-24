import type { ColorKey } from "./types";

// Static class maps so Tailwind can see every class at build time.
export interface ColorClasses {
  soft: string; // light background
  softer: string; // slightly stronger background
  text: string; // readable text on soft bg
  border: string;
  ring: string;
  solid: string; // solid fill
  bar: string; // progress bar fill
  gradient: string; // gradient fill (use with bg-gradient-to-*)
  hover: string;
  pop: string; // flat poster paint with ink text
}

export const COLORS: Record<ColorKey, ColorClasses> = {
  rose: {
    soft: "bg-rose-50",
    softer: "bg-rose-100",
    text: "text-rose-700",
    border: "border-rose-200",
    ring: "ring-rose-200",
    solid: "bg-rose-500",
    bar: "bg-rose-500",
    gradient: "from-rose-400 to-red-500",
    hover: "hover:bg-rose-100",
    pop: "bg-pop-rose text-ink",
  },
  orange: {
    soft: "bg-orange-50",
    softer: "bg-orange-100",
    text: "text-orange-700",
    border: "border-orange-200",
    ring: "ring-orange-200",
    solid: "bg-orange-500",
    bar: "bg-orange-500",
    gradient: "from-orange-400 to-amber-500",
    hover: "hover:bg-orange-100",
    pop: "bg-pop-orange text-ink",
  },
  amber: {
    soft: "bg-amber-50",
    softer: "bg-amber-100",
    text: "text-amber-700",
    border: "border-amber-200",
    ring: "ring-amber-200",
    solid: "bg-amber-500",
    bar: "bg-amber-500",
    gradient: "from-amber-400 to-yellow-500",
    hover: "hover:bg-amber-100",
    pop: "bg-pop-amber text-ink",
  },
  lime: {
    soft: "bg-lime-50",
    softer: "bg-lime-100",
    text: "text-lime-700",
    border: "border-lime-200",
    ring: "ring-lime-200",
    solid: "bg-lime-500",
    bar: "bg-lime-500",
    gradient: "from-lime-400 to-green-500",
    hover: "hover:bg-lime-100",
    pop: "bg-pop-lime text-ink",
  },
  emerald: {
    soft: "bg-emerald-50",
    softer: "bg-emerald-100",
    text: "text-emerald-700",
    border: "border-emerald-200",
    ring: "ring-emerald-200",
    solid: "bg-emerald-500",
    bar: "bg-emerald-500",
    gradient: "from-emerald-400 to-teal-500",
    hover: "hover:bg-emerald-100",
    pop: "bg-pop-emerald text-ink",
  },
  teal: {
    soft: "bg-teal-50",
    softer: "bg-teal-100",
    text: "text-teal-700",
    border: "border-teal-200",
    ring: "ring-teal-200",
    solid: "bg-teal-500",
    bar: "bg-teal-500",
    gradient: "from-teal-400 to-emerald-600",
    hover: "hover:bg-teal-100",
    pop: "bg-pop-teal text-ink",
  },
  sky: {
    soft: "bg-sky-50",
    softer: "bg-sky-100",
    text: "text-sky-700",
    border: "border-sky-200",
    ring: "ring-sky-200",
    solid: "bg-sky-500",
    bar: "bg-sky-500",
    gradient: "from-sky-400 to-blue-500",
    hover: "hover:bg-sky-100",
    pop: "bg-pop-sky text-ink",
  },
  indigo: {
    soft: "bg-indigo-50",
    softer: "bg-indigo-100",
    text: "text-indigo-700",
    border: "border-indigo-200",
    ring: "ring-indigo-200",
    solid: "bg-indigo-500",
    bar: "bg-indigo-500",
    gradient: "from-indigo-400 to-violet-500",
    hover: "hover:bg-indigo-100",
    pop: "bg-pop-indigo text-ink",
  },
  violet: {
    soft: "bg-violet-50",
    softer: "bg-violet-100",
    text: "text-violet-700",
    border: "border-violet-200",
    ring: "ring-violet-200",
    solid: "bg-violet-500",
    bar: "bg-violet-500",
    gradient: "from-violet-400 to-purple-500",
    hover: "hover:bg-violet-100",
    pop: "bg-pop-violet text-ink",
  },
  fuchsia: {
    soft: "bg-fuchsia-50",
    softer: "bg-fuchsia-100",
    text: "text-fuchsia-700",
    border: "border-fuchsia-200",
    ring: "ring-fuchsia-200",
    solid: "bg-fuchsia-500",
    bar: "bg-fuchsia-500",
    gradient: "from-fuchsia-400 to-pink-500",
    hover: "hover:bg-fuchsia-100",
    pop: "bg-pop-fuchsia text-ink",
  },
  pink: {
    soft: "bg-pink-50",
    softer: "bg-pink-100",
    text: "text-pink-700",
    border: "border-pink-200",
    ring: "ring-pink-200",
    solid: "bg-pink-500",
    bar: "bg-pink-500",
    gradient: "from-pink-400 to-fuchsia-500",
    hover: "hover:bg-pink-100",
    pop: "bg-pop-pink text-ink",
  },
  cyan: {
    soft: "bg-cyan-50",
    softer: "bg-cyan-100",
    text: "text-cyan-700",
    border: "border-cyan-200",
    ring: "ring-cyan-200",
    solid: "bg-cyan-500",
    bar: "bg-cyan-500",
    gradient: "from-cyan-400 to-sky-500",
    hover: "hover:bg-cyan-100",
    pop: "bg-pop-cyan text-ink",
  },
  slate: {
    soft: "bg-slate-50",
    softer: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    ring: "ring-slate-200",
    solid: "bg-slate-500",
    bar: "bg-slate-500",
    gradient: "from-slate-400 to-slate-600",
    hover: "hover:bg-slate-100",
    pop: "bg-pop-slate text-ink",
  },
};

export function color(key: string | null | undefined): ColorClasses {
  return COLORS[(key as ColorKey) ?? "violet"] ?? COLORS.violet;
}

// Level colours climb from green (beginner) to purple (advanced).
const LEVEL_COLORS: ColorKey[] = ["emerald", "teal", "sky", "indigo", "violet", "fuchsia"];
export function levelColor(sortOrder: number | undefined | null): ColorClasses {
  const idx = Math.max(0, ((sortOrder ?? 1) - 1) % LEVEL_COLORS.length);
  return COLORS[LEVEL_COLORS[idx]];
}
