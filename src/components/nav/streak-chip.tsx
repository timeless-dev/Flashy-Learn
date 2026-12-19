"use client";

import { Flame } from "lucide-react";
import { useActivity } from "@/lib/progress/hooks";
import { computeStreak } from "@/lib/progress/stats";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

export function StreakChip({ className }: { className?: string }) {
  const { activity, loading } = useActivity(400);
  const now = useNow(60_000);
  if (loading || !now) return null;
  const { streak, doneToday } = computeStreak(activity, now);
  return (
    <div
      title={doneToday ? "You practised today — streak safe!" : streak ? "Practise today to keep your streak" : "Start a streak today"}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-bold",
        doneToday ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-500",
        className,
      )}
    >
      <Flame className={cn("size-[18px]", doneToday && "fill-orange-400")} />
      {streak}
    </div>
  );
}
