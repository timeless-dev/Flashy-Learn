import { ArrowLeftRight, BookOpen, FileCheck2, Grid3x3, Headphones, Layers, ListChecks, Puzzle, TextCursorInput } from "lucide-react";
import Link from "next/link";
import { SCRIPT_GUIDES } from "@/components/alphabet/guides";
import { color } from "@/lib/colors";
import { MODES, modeHref, type ModeId } from "@/lib/modes";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";

export const MODE_ICONS: Record<ModeId, typeof Layers> = {
  flashcards: Layers,
  meaning: ListChecks,
  reverse: ArrowLeftRight,
  listening: Headphones,
  cloze: TextCursorInput,
  match: Puzzle,
  memory: Grid3x3,
  exam: FileCheck2,
  alphabet: BookOpen,
};

export function ModeGrid({
  language,
  examName,
  scope,
  compact = false,
  only,
}: {
  language: Language;
  examName?: string | null;
  scope?: { topic?: string | null; level?: string | null };
  compact?: boolean;
  only?: ModeId[];
}) {
  const modes = MODES.filter((m) => (!only || only.includes(m.id)) && (m.id !== "exam" || !scope?.topic));
  return (
    <div className={cn("grid gap-3", compact ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" : "grid-cols-2 lg:grid-cols-4")}>
      {modes.map((m) => {
        const Icon = MODE_ICONS[m.id];
        const c = color(m.color);
        const title = m.id === "exam" && examName ? `${examName} practice` : m.title;
        return (
          <Link
            key={m.id}
            href={modeHref(language.code, m, scope)}
            className={cn("group relative flex min-h-44 flex-col overflow-hidden rounded-[1.75rem] p-5 text-ink transition duration-200 hover:-rotate-1 hover:scale-[1.02]", c.pop)}
          >
            <Icon
              className="absolute -bottom-4 -right-4 size-24 rotate-12 text-ink/15 transition duration-300 group-hover:rotate-0 group-hover:text-ink/25"
              strokeWidth={1.75}
            />
            <h3 className={cn("font-display relative uppercase", compact ? "text-2xl leading-[0.92]" : "text-[1.7rem] leading-[0.92] sm:text-3xl sm:leading-[0.92]")}>{title}</h3>
            {!compact && <p className="relative mt-2 text-[13px] font-medium leading-snug">{m.blurb}</p>}
            <span className="relative mt-auto pt-4 text-[11px] font-bold">
              {m.science}
            </span>
          </Link>
        );
      })}
      {!scope && language.script_name && !only && (
        <Link
          href={`/${language.code}/alphabet`}
          className="group relative flex min-h-44 flex-col overflow-hidden rounded-[1.75rem] bg-tomato p-5 text-ink transition duration-200 hover:-rotate-1 hover:scale-[1.02]"
        >
          <span className="font-display absolute -bottom-3 -right-2 rotate-12 text-8xl leading-none text-ink/20 transition duration-300 group-hover:rotate-0">{SCRIPT_GUIDES[language.code]?.tile.sign ?? language.native_name[0]}</span>
          <h3 className="font-display relative text-[1.7rem] uppercase leading-[0.92] sm:text-3xl">{language.script_name} guide</h3>
          {!compact && <p className="relative mt-2 text-[13px] font-semibold leading-snug">{SCRIPT_GUIDES[language.code]?.tile.text ?? "Every letter with its sound and a memory hook."}</p>}
          <span className="relative mt-auto pt-4 text-[11px] font-bold">Foundations</span>
        </Link>
      )}
    </div>
  );
}
