"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Language } from "@/lib/types";
import { useStoredString } from "@/lib/use-stored";
import { cn } from "@/lib/utils";
import { LAST_LANG_KEY } from "../language-context";
import { buttonVariants } from "../ui/button";

/** Returning learners jump straight back in; new visitors start with the first language. */
function useTarget(languages: Language[]) {
  const last = useStoredString(LAST_LANG_KEY);
  const active = languages.filter((l) => l.is_active);
  const target = active.find((l) => l.code === last) ?? active[0];
  return { target, returning: !!target && target.code === last };
}

/** With `pickHref`, newcomers are sent to choose a language instead of being given the first one. */
export function ContinueCta({
  languages,
  variant = "cream",
  className,
  pickHref,
}: {
  languages: Language[];
  variant?: "cream" | "dark";
  className?: string;
  pickHref?: string;
}) {
  const { target, returning } = useTarget(languages);
  if (!target) return null;
  if (pickHref && !returning)
    return (
      <a href={pickHref} className={buttonVariants({ size: "xl", variant, className: cn("w-full max-w-sm", className) })}>
        Pick a language <ArrowRight className="size-5" />
      </a>
    );
  return (
    <Link href={`/${target.code}`} className={buttonVariants({ size: "xl", variant, className: cn("w-full max-w-sm", className) })}>
      {returning ? `Continue ${target.name}` : `Start learning ${target.name}`} <ArrowRight className="size-5" />
    </Link>
  );
}

/** Round arrow at the end of the landing nav. */
export function ContinueArrow({ languages, pickHref }: { languages: Language[]; pickHref?: string }) {
  const { target, returning } = useTarget(languages);
  if (!target) return null;
  const pick = pickHref && !returning;
  return (
    <Link
      href={pick ? pickHref : `/${target.code}`}
      aria-label={pick ? "Pick a language" : returning ? `Continue ${target.name}` : `Start learning ${target.name}`}
      className="group grid size-11 place-items-center rounded-full bg-cream text-ink transition hover:bg-lemon"
    >
      <ArrowRight className="size-5 transition group-hover:translate-x-0.5" strokeWidth={2.5} />
    </Link>
  );
}
