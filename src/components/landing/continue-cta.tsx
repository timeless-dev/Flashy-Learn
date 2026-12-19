"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Language } from "@/lib/types";
import { useStoredString } from "@/lib/use-stored";
import { LAST_LANG_KEY } from "../language-context";
import { buttonVariants } from "../ui/button";

/** Returning learners jump straight back in; new visitors start with the first language. */
export function ContinueCta({ languages }: { languages: Language[] }) {
  const last = useStoredString(LAST_LANG_KEY);
  const active = languages.filter((l) => l.is_active);
  const target = active.find((l) => l.code === last) ?? active[0];
  if (!target) return null;
  const returning = target.code === last;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={`/${target.code}`} className={buttonVariants({ size: "xl" })}>
        {returning ? `Continue ${target.name}` : `Start learning ${target.name}`} <ArrowRight className="size-5" />
      </Link>
      {target.script_name && (
        <Link href={`/${target.code}/alphabet`} className={buttonVariants({ size: "xl", variant: "outline" })}>
          {returning ? "Practise" : "First, learn"} {target.script_name}
        </Link>
      )}
    </div>
  );
}
