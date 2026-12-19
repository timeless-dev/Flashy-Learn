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
      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition",
      active ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300",
    );

  return (
    <div className="space-y-6">
      <div className="surface space-y-3 p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">What do you want to practise?</p>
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
        <p className="mb-3 text-sm text-slate-500">
          Practising: <b className="text-ink">{label}</b>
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
                className="group surface flex gap-4 p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl transition group-hover:scale-110", c.soft, c.text)}>
                  <Icon className="size-6" />
                </span>
                <span>
                  <span className="block font-bold text-ink">{title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-slate-500">{m.blurb}</span>
                  <span className={cn("mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide", c.soft, c.text)}>
                    {m.science}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
