"use client";

import { Flame } from "lucide-react";
import Link from "next/link";
import { useActivity } from "@/lib/progress/hooks";
import { computeStreak } from "@/lib/progress/stats";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

/** The streak, and the way to the progress page. */
export function StreakChip({ href }: { href: string }) {
  const { activity, loading } = useActivity(400);
  const now = useNow(60_000);
  if (loading || !now) return null;
  const { streak, doneToday } = computeStreak(activity, now);
  return (
    <Link
      href={href}
      aria-label={`Your progress. Streak: ${streak} ${streak === 1 ? "day" : "days"}`}
      title={doneToday ? "You practised today — streak safe!" : streak ? "Practise today to keep your streak" : "Start a streak today"}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink transition hover:bg-card",
        doneToday ? "bg-lemon" : "bg-cream",
      )}
    >
      <Flame className={cn("size-[18px]", doneToday && "fill-tomato")} />
      {streak}
    </Link>
  );
}
