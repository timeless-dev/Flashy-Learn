import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  max = 100,
  className,
  barClassName = "bg-brand-500",
}: {
  value: number;
  max?: number;
  className?: string;
  barClassName?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500 ease-out", barClassName)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Learning stages use one hue, light → dark, because they are ordered. */
export const MASTERY_COLORS = {
  learning: "bg-emerald-300",
  young: "bg-emerald-500",
  mature: "bg-emerald-700",
} as const;

/** Stacked bar for mastery: learning / young / mature out of total. */
export function MasteryBar({
  learning,
  young,
  mature,
  total,
  className,
}: {
  learning: number;
  young: number;
  mature: number;
  total: number;
  className?: string;
}) {
  const rest = Math.max(0, total - mature - young - learning);
  const segments = [
    { n: mature, cls: MASTERY_COLORS.mature, label: "mastered" },
    { n: young, cls: MASTERY_COLORS.young, label: "reviewing" },
    { n: learning, cls: MASTERY_COLORS.learning, label: "learning" },
    { n: rest, cls: "bg-slate-100", label: "not started" },
  ].filter((s) => s.n > 0);
  return (
    <div className={cn("flex h-2 w-full gap-[2px] overflow-hidden rounded-full", className)} role="img" aria-label={`${mature} mastered, ${young} reviewing, ${learning} learning of ${total}`}>
      {segments.length === 0 && <div className="h-full w-full bg-slate-100" />}
      {segments.map((s) => (
        <div key={s.label} className={cn("h-full transition-[flex-grow] duration-500", s.cls)} style={{ flexGrow: s.n, flexBasis: 0 }} title={`${s.n} ${s.label}`} />
      ))}
    </div>
  );
}

export function Ring({
  value,
  max,
  size = 72,
  stroke = 8,
  className,
  trackClass = "stroke-slate-100",
  barClass = "stroke-brand-500",
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  className?: string;
  trackClass?: string;
  barClass?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={trackClass} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={cn("transition-[stroke-dashoffset] duration-700 ease-out", barClass)}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", className)}>
      {children}
    </span>
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "hidden min-w-5 items-center justify-center rounded-md border border-slate-200 bg-card px-1.5 font-sans text-[10px] font-semibold text-slate-500 shadow-[0_1px_0_rgb(0_0_0/0.06)] sm:inline-flex",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <div>
        <h2 className="font-display uppercase text-ink text-3xl leading-none sm:text-5xl">{title}</h2>
        {subtitle && <div className="mt-0.5 text-sm text-slate-500">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-slate-200/60", className)} />;
}
