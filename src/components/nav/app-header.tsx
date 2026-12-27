"use client";

import { useLanguage } from "../language-context";

import { BarChart3, BookOpen, Check, ChevronDown, GraduationCap, Home, Languages, Layers, NotebookText, Swords, Trophy } from "lucide-react";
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
    { href: `${base}/lessons`, label: "Lessons", icon: NotebookText },
    { href: `${base}/topics`, label: "Topics", icon: Layers },
    { href: `${base}/levels`, label: "Levels", icon: GraduationCap },
    { href: `${base}/practice`, label: "Practice", icon: Swords },
    ...(lang.script_name ? [{ href: `${base}/alphabet`, label: lang.script_name, icon: BookOpen }] : []),
    { href: `${base}/progress`, label: "Progress", icon: BarChart3 },
    { href: `${base}/leaderboard`, label: "Ranks", icon: Trophy },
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
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-cream px-3 text-sm font-bold text-ink transition hover:bg-card"
        aria-expanded={open}
        aria-label="Change language"
      >
        <span className="font-display text-lg leading-none">{Array.from(current.native_name)[0] ?? <Languages className="size-4" />}</span>
        <span className="hidden sm:inline lg:hidden">{current.name}</span>
        <ChevronDown className="size-4 max-[359px]:hidden" strokeWidth={2.5} />
      </button>
      {open && (
        <div className="absolute left-0 top-12 z-50 w-64 rounded-3xl bg-card p-2 text-ink shadow-lift animate-fade-up">
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">I&apos;m learning</p>
          {languages.map((l) =>
            l.is_active ? (
              <Link
                key={l.code}
                href={`/${l.code}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50"
              >
                <span className="font-display grid size-9 place-items-center rounded-xl bg-candy text-lg leading-none">{Array.from(l.native_name)[0]}</span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-800">{l.name}</span>
                  <span lang={l.code} className="font-kr block text-xs text-slate-500">{l.native_name}</span>
                </span>
                {l.code === current.code && <Check className="size-4 text-brand-600" />}
              </Link>
            ) : (
              <div key={l.code} className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 opacity-60">
                <span className="font-display grid size-9 place-items-center rounded-xl bg-slate-200 text-lg leading-none">{Array.from(l.native_name)[0]}</span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-700">{l.name}</span>
                  <span className="block text-xs text-slate-400">{l.native_name}</span>
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">Soon</span>
              </div>
            ),
          )}
          <Link href="/#languages" onClick={() => setOpen(false)} className="mt-1 block rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-600 hover:bg-slate-50">
            About Flashy and its languages
          </Link>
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
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div className="mx-auto flex h-16 max-w-[69rem] items-center gap-3 rounded-[1.5rem] bg-tomato pl-4 pr-3 text-cream shadow-lift sm:pl-5">
        <Logo href={`/${language.code}`} className="[&>span:last-child]:max-sm:hidden" />
        <LanguageSwitcher current={language} languages={languages} />
        <nav className="font-display hidden items-center text-lg uppercase leading-none lg:flex" aria-label="Main">
          {items.map((it) => {
            const active = isActive(pathname, it.href, it.exact);
            return (
              <Link
                key={it.href}
                href={it.href}
                className={cn(
                  "rounded-full px-2 py-2.5 transition",
                  // On smaller screens this one moves to the lessons page, where it is linked too.
                  it.label === language.script_name && "hidden xl:inline",
                  active ? "bg-cream text-ink" : "text-cream hover:text-ink",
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
  // Six fit. The script guide is on the lessons page, and the ranks are on the home page.
  const items = navItems(language).filter((i) => i.label !== language.script_name && i.label !== "Ranks");
  return (
    <nav
      className="fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-40 mx-auto max-w-md rounded-[1.75rem] bg-ink shadow-lift lg:hidden"
      aria-label="Main"
    >
      <div className="grid grid-cols-6 px-1.5">
        {items.map((it) => {
          const active = isActive(pathname, it.href, it.exact);
          const Icon = it.icon;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition",
                active ? "text-lemon" : "text-cream/80 hover:text-cream",
              )}
            >
              <span className={cn("grid h-7 w-12 place-items-center rounded-full transition max-[380px]:w-10", active && "bg-lemon text-ink")}>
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
