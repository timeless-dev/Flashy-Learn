"use client";

import { useLanguage } from "../language-context";

import { BarChart3, BookOpen, Check, ChevronDown, GraduationCap, Home, Languages, Layers, Swords } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AccountButton } from "./account-button";
import { Logo } from "./logo";
import { StreakChip } from "./streak-chip";

export function navItems(lang: Language) {
  const base = `/${lang.code}`;
  return [
    { href: base, label: "Home", icon: Home, exact: true },
    { href: `${base}/topics`, label: "Topics", icon: Layers },
    { href: `${base}/levels`, label: "Levels", icon: GraduationCap },
    { href: `${base}/practice`, label: "Practice", icon: Swords },
    ...(lang.script_name ? [{ href: `${base}/alphabet`, label: lang.script_name, icon: BookOpen }] : []),
    { href: `${base}/progress`, label: "Progress", icon: BarChart3 },
  ];
}

export function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function LanguageSwitcher({ current, languages }: { current: Language; languages: Language[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
        aria-expanded={open}
        aria-label="Change language"
      >
        <span className="text-base leading-none">{current.flag ?? <Languages className="size-4" />}</span>
        <span className="hidden sm:inline">{current.name}</span>
        <ChevronDown className="size-4 text-slate-400" />
      </button>
      {open && (
        <div className="absolute left-0 top-12 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift animate-fade-up">
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">I&apos;m learning</p>
          {languages.map((l) =>
            l.is_active ? (
              <Link
                key={l.code}
                href={`/${l.code}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50"
              >
                <span className="text-xl">{l.flag}</span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-800">{l.name}</span>
                  <span className="font-kr block text-xs text-slate-500">{l.native_name}</span>
                </span>
                {l.code === current.code && <Check className="size-4 text-brand-600" />}
              </Link>
            ) : (
              <div key={l.code} className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 opacity-60">
                <span className="text-xl grayscale">{l.flag}</span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-700">{l.name}</span>
                  <span className="block text-xs text-slate-400">{l.native_name}</span>
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">Soon</span>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

export function AppHeader({ languages }: { languages: Language[] }) {
  const language = useLanguage();
  const pathname = usePathname();
  const items = navItems(language);
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Logo href={`/${language.code}`} />
        <LanguageSwitcher current={language} languages={languages} />
        <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {items.map((it) => {
            const active = isActive(pathname, it.href, it.exact);
            return (
              <Link
                key={it.href}
                href={it.href}
                className={cn(
                  "rounded-xl px-3 py-2 text-sm font-semibold transition",
                  active ? "bg-white text-brand-700 shadow-soft" : "text-slate-500 hover:text-slate-900",
                )}
              >
                {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <StreakChip />
          <AccountButton compact />
        </div>
      </div>
    </header>
  );
}

export function MobileNav() {
  const language = useLanguage();
  const pathname = usePathname();
  const items = navItems(language).filter((i) => i.label !== language.script_name);
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/70 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="Main"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((it) => {
          const active = isActive(pathname, it.href, it.exact);
          const Icon = it.icon;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition",
                active ? "text-brand-600" : "text-slate-400",
              )}
            >
              <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-brand-50")}>
                <Icon className="size-5" />
              </span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
