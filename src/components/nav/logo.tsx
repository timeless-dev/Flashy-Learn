import Link from "next/link";
import { cn } from "@/lib/utils";

/** Inherits its text colour, so it works on tomato and on cream. */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Flashy home">
      {/* a flashcard that is pleased to see you; keep in step with app/icon.svg */}
      <span className="relative grid size-9 place-items-center">
        <span className="absolute inset-0 rotate-12 rounded-xl bg-candy transition group-hover:rotate-[24deg]" />
        <span className="absolute inset-0 -rotate-6 rounded-xl bg-lemon transition group-hover:-rotate-12" />
        <svg viewBox="0 0 36 36" className="relative size-9 -rotate-6 text-ink" fill="none" aria-hidden focusable="false">
          <circle cx="12.5" cy="14" r="2.6" fill="currentColor" />
          <circle cx="23.5" cy="14" r="2.6" fill="currentColor" />
          <path d="M10 20.5c3 7.5 13 7.5 16 0Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="font-display text-[1.7rem] uppercase leading-none">Flashy</span>
    </Link>
  );
}
