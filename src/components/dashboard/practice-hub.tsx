"use client";

import Link from "next/link";
import { useState } from "react";
import { color } from "@/lib/colors";
import { MODES, modeHref } from "@/lib/modes";
import type { Level, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { MODE_ICONS_CLIENT } from "./mode-icons";

type ScopeSel = { kind: "all" } | { kind: "topic"; slug: string } | { kind: "level"; slug: string };

export function PracticeHub({ topics, levels, examName }: { topics: Topic[]; levels: Level[]; examName: string | null }) {
  const language = useLanguage();
  const [sel, setSel] = useState<ScopeSel>({ kind: "all" });
  const scope = sel.kind === "topic" ? { topic: sel.slug } : sel.kind === "level" ? { level: sel.slug } : {};
  const label =
    sel.kind === "topic"
      ? topics.find((t) => t.slug === sel.slug)?.name
      : sel.kind === "level"
        ? (() => {
            const l = levels.find((x) => x.slug === sel.slug);
            return l ? `${l.tier ?? ""} ${l.name}`.trim() : "";
          })()
        : `All ${language.name}`;

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition",
      active ? "bg-ink text-cream" : "bg-slate-100 text-ink hover:bg-lemon",
    );

  return (
    <div className="space-y-6">
      <div className="surface space-y-3 p-4 sm:p-5">
        <p className="font-display text-2xl uppercase leading-none text-ink">What do you want to practise?</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setSel({ kind: "all" })} className={chip(sel.kind === "all")}>
            🌏 Everything
          </button>
          {levels.map((l) => (
            <button
              key={l.slug}
              type="button"
              onClick={() => setSel({ kind: "level", slug: l.slug })}
              className={chip(sel.kind === "level" && sel.slug === l.slug)}
            >
              {l.tier ? `${l.tier.replace(/^.*\s/, "")} · ` : ""}
              {l.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {topics.map((t) => (
            <button
              key={t.slug}
              type="button"
              onClick={() => setSel({ kind: "topic", slug: t.slug })}
              className={chip(sel.kind === "topic" && sel.slug === t.slug)}
            >
              <span>{t.icon}</span> {t.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="font-display mb-4 text-3xl uppercase leading-none text-ink sm:text-4xl">
          {label}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODES.filter((m) => m.id !== "exam" || sel.kind !== "topic").map((m) => {
            const Icon = MODE_ICONS_CLIENT[m.id];
            const c = color(m.color);
            const title = m.id === "exam" && examName ? `${examName} practice` : m.title;
            return (
              <Link
                key={m.id}
                href={modeHref(language.code, m, scope)}
                className={cn("group relative flex min-h-40 flex-col overflow-hidden rounded-[1.75rem] p-5 text-ink transition duration-200 hover:-rotate-1 hover:scale-[1.02]", c.pop)}
              >
                <Icon
                  className="absolute -bottom-4 -right-4 size-24 rotate-12 text-ink/15 transition duration-300 group-hover:rotate-0 group-hover:text-ink/25"
                  strokeWidth={1.75}
                />
                <span className="font-display relative block text-3xl uppercase leading-[0.92]">{title}</span>
                <span className="relative mt-2 block max-w-64 text-sm font-medium leading-snug">{m.blurb}</span>
                <span className="relative mt-auto block pt-4 text-[11px] font-bold">{m.science}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
