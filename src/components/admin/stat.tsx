import { ArrowDown, ArrowUp } from "lucide-react";
import { change, count } from "@/lib/admin-figures";
import { cn } from "@/lib/utils";

/** One figure. With `before` it also says how it compares with last month. */
export function Stat({ label, value, now, before, hint, className }: { label: string; value?: string; now?: number; before?: number; hint?: React.ReactNode; className?: string }) {
  const moved = now !== undefined && before !== undefined ? change(now, before) : null;
  return (
    <div className={cn("surface p-4 sm:p-5", className)}>
      <dt className="text-sm font-bold text-slate-700">{label}</dt>
      <dd>
        <span className="font-display mt-2 block text-4xl leading-none text-ink sm:text-5xl">{value ?? count(now ?? 0)}</span>
        {moved && (
          <span className="mt-2.5 flex flex-wrap items-center gap-x-1.5 text-sm text-slate-600">
            <span className="inline-flex items-center gap-0.5 font-bold text-ink">
              {moved.startsWith("+") && <ArrowUp className="size-3.5" aria-hidden />}
              {moved.startsWith("−") && <ArrowDown className="size-3.5" aria-hidden />}
              {moved === "0%" ? "Same" : moved}
            </span>
            from {count(before ?? 0)}
          </span>
        )}
        {hint && <span className="mt-2.5 block text-sm leading-snug text-slate-600">{hint}</span>}
      </dd>
    </div>
  );
}
