"use client";

import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { levelBadge } from "@/lib/study-text";
import type { Level } from "@/lib/types";
import { cn } from "@/lib/utils";
import { buttonVariants } from "../ui/button";

const PAINT = ["bg-cream", "bg-candy", "bg-lemon", "bg-leaf", "bg-tomato", "bg-pop-violet", "bg-pop-sky"];

/** An exam's levels as a staircase. Pick a step and the mascot hops to it. */
export function LevelStairs({
  lang,
  levels,
  examName,
  script,
  mascot,
}: {
  lang: string;
  levels: Level[];
  examName?: string;
  /** Adds the writing system as a first step. */
  script?: { name: string; label: string; body: string };
  mascot: React.ReactNode;
}) {
  const steps = [
    ...(script
      ? [{ key: "script", label: script.label, title: script.name, sub: "The writing system", body: script.body, href: `/${lang}/alphabet`, cta: `Learn ${script.name}` }]
      : []),
    ...levels.map((l) => ({
      key: l.slug,
      label: levelBadge(l),
      title: l.name,
      sub: [l.tier, l.cefr && `about CEFR ${l.cefr}`].filter(Boolean).join(", "),
      body: [l.description, `${l.card_count.toLocaleString("en-US")} cards ready to study.`].filter(Boolean).join(" "),
      href: `/${lang}/levels/${l.slug}`,
      cta: `Open ${l.name}`,
    })),
  ];
  const [at, setAt] = useState(0);
  const step = steps[at];
  const n = steps.length;
  const height = (i: number) => 22 + (i / Math.max(1, n - 1)) * 48; // % of the stage

  return (
    <div>
      <div className="relative mx-auto h-80 max-w-4xl sm:h-[26rem]">
        <motion.div
          className="pointer-events-none absolute z-10 w-[15%] min-w-14 -translate-x-1/2"
          initial={false}
          animate={{ left: `${((at + 0.5) / n) * 100}%`, bottom: `${height(at)}%` }}
          transition={{ left: { duration: 0.45, ease: "easeInOut" }, bottom: { type: "spring", stiffness: 210, damping: 13 } }}
        >
          <motion.div key={at} initial={{ rotate: -10 }} animate={{ rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 8 }}>
            {mascot}
          </motion.div>
        </motion.div>
        <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-2" role="group" aria-label={`${examName ?? "Course"} levels`}>
          {steps.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setAt(i)}
              aria-pressed={i === at}
              aria-label={`${s.title}, ${s.sub}`}
              style={{ height: `${height(i)}%` }}
              className={cn(
                "font-display flex flex-1 items-start justify-center rounded-t-2xl pt-3 text-ink transition hover:brightness-105 sm:rounded-t-[1.75rem] sm:pt-5",
                PAINT[i % PAINT.length],
                i === 0 && script ? "text-lg sm:text-4xl" : s.label.length > 2 ? "whitespace-nowrap text-2xl sm:text-5xl" : "text-4xl sm:text-7xl",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative rounded-[1.75rem] bg-ink p-6 text-cream sm:flex sm:items-center sm:gap-8 sm:p-8" aria-live="polite">
        <div className="flex-1">
          <p className="font-display text-4xl uppercase leading-none sm:text-5xl">{step.title}</p>
          <p className="mt-2 text-sm font-bold text-lemon">{step.sub}</p>
          <p className="mt-2 max-w-xl leading-relaxed text-cream/90">{step.body}</p>
        </div>
        <Link href={step.href} className={buttonVariants({ variant: "cream", size: "xl", className: "mt-5 w-full sm:mt-0 sm:w-auto" })}>
          {step.cta} <ArrowRight className="size-5" />
        </Link>
      </div>
    </div>
  );
}
