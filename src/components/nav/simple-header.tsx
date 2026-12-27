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
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between rounded-[1.5rem] bg-tomato pl-4 pr-3 text-cream shadow-lift sm:pl-5">
        <Logo />
        {lang && (
          <Link
            href={`/${lang}`}
            aria-label="Back to learning"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-cream px-4 text-sm font-bold text-ink hover:bg-card"
          >
            <ArrowLeft className="size-4" />
            <span>
              Back<span className="max-[26rem]:hidden"> to learning</span>
            </span>
          </Link>
        )}
      </div>
    </header>
  );
}
