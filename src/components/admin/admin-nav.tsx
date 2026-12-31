"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { isActive } from "../nav/app-header";
import { Logo } from "../nav/logo";

const ITEMS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/audience", label: "Audience" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/words", label: "Words" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/feedback", label: "Feedback" },
];

export function AdminNav() {
  const path = usePathname();
  const row = useRef<HTMLElement>(null);
  // On a phone the row scrolls sideways; keep the open page in sight.
  useEffect(() => {
    const el = row.current;
    const link = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && link) el.scrollLeft = link.offsetLeft - (el.clientWidth - link.offsetWidth) / 2;
  }, [path]);

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5 print:hidden">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[1.5rem] bg-tomato text-cream shadow-lift lg:flex lg:h-16 lg:items-center lg:gap-6 lg:px-4">
        <div className="flex h-14 items-center justify-between pl-4 pr-3 lg:contents">
          <Logo href="/admin" />
          <Link href="/" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-cream px-4 text-sm font-bold text-ink hover:bg-card lg:order-last">
            <ArrowLeft className="size-4" /> To the site
          </Link>
        </div>
        <nav ref={row} aria-label="Admin" className="scrollbar-none relative flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:p-0">
          {ITEMS.map((i) => {
            const on = isActive(path, i.href, i.exact);
            return (
              <Link
                key={i.href}
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={cn("inline-flex h-10 shrink-0 items-center rounded-full px-4 text-[15px] font-bold", on ? "bg-cream text-ink" : "bg-ink/20 text-white hover:bg-ink/35")}
              >
                {i.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

/** Title row of an admin page. */
export function PageTitle({ title, hint, children }: { title: string; hint?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 print:hidden">
      <div>
        <h1 className="font-display text-4xl uppercase leading-none text-ink sm:text-5xl">{title}</h1>
        {hint && <p className="mt-1.5 max-w-prose text-sm text-slate-600">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
