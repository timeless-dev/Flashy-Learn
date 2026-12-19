"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useStoredString } from "@/lib/use-stored";
import { LAST_LANG_KEY } from "../language-context";
import { Logo } from "./logo";

/** Header for pages that live outside a language (settings, login). */
export function SimpleHeader() {
  const lang = useStoredString(LAST_LANG_KEY);
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Logo />
        {lang && (
          <Link
            href={`/${lang}`}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-ink"
          >
            <ArrowLeft className="size-4" /> Back to learning
          </Link>
        )}
      </div>
    </header>
  );
}
