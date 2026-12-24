"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./ui/primitives";

export function SessionTopBar({
  exitHref,
  title,
  progress,
  total,
  right,
}: {
  exitHref: string;
  title: React.ReactNode;
  progress: number;
  total: number;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
        <Link
          href={exitHref}
          aria-label="Exit session"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-cream transition hover:bg-slate-700"
        >
          <X className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold text-slate-500">{title}</p>
            <p className="shrink-0 text-xs font-semibold tabular-nums text-slate-400">
              {Math.min(progress, total)}/{total}
            </p>
          </div>
          <ProgressBar value={progress} max={Math.max(1, total)} className="h-3 bg-slate-200" barClassName="bg-tomato" />
        </div>
        {right && <div className="flex shrink-0 items-center gap-1">{right}</div>}
      </div>
    </header>
  );
}

export function StatTile({
  label,
  value,
  sub,
  className,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-3xl bg-card p-4", className)}>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {icon}
        {label}
      </div>
      <div className="font-display mt-2 text-left text-4xl leading-none tabular-nums text-ink">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

export function SessionSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl flex-1 px-4 pt-24">
      <div className="h-[420px] animate-pulse rounded-[2rem] bg-card shadow-card" />
      <div className="mt-6 grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-2xl bg-slate-200/60" />
        ))}
      </div>
    </div>
  );
}
