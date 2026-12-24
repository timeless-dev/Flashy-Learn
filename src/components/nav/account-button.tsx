"use client";

import { LogIn, LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

export function AccountButton({ compact = false }: { compact?: boolean }) {
  const { user, authReady, signOut } = useProgress();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (!authReady) return <div className="size-10 animate-pulse rounded-full bg-slate-200/70" />;

  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <Link
          href="/settings"
          aria-label="Settings"
          className="grid size-10 place-items-center rounded-full text-cream transition hover:bg-cream hover:text-ink"
        >
          <Settings className="size-5" strokeWidth={2.25} />
        </Link>
        {isSupabaseConfigured && (
          <Link
            href={`/login?next=${encodeURIComponent(pathname)}`}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-cream transition hover:bg-slate-700",
              compact && "px-3",
            )}
          >
            <LogIn className="size-4" />
            <span className={cn(compact && "hidden sm:inline")}>Sign in</span>
          </Link>
        )}
      </div>
    );
  }

  const initial = (user.email ?? "?").charAt(0).toUpperCase();
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="grid size-10 place-items-center rounded-full bg-ink text-sm font-bold text-cream"
        aria-label="Account menu"
        aria-expanded={open}
      >
        {initial}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-3xl bg-card p-2 text-ink shadow-lift animate-fade-up">
          <div className="flex items-center gap-2 px-3 py-2.5">
            <UserRound className="size-4 text-slate-400" />
            <span className="truncate text-sm font-medium text-slate-700">{user.email}</span>
          </div>
          <div className="my-1 h-px bg-slate-100" />
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <Settings className="size-4" /> Settings
          </Link>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-poppy hover:bg-pop-rose/20"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
