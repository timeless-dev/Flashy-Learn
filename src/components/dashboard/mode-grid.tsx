import { ArrowLeftRight, BookOpen, FileCheck2, Headphones, Layers, ListChecks, Puzzle, TextCursorInput } from "lucide-react";
import Link from "next/link";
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
            className="group surface relative flex flex-col overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className={cn("grid size-11 place-items-center rounded-2xl transition group-hover:scale-110", c.soft, c.text)}>
              <Icon className="size-5" />
            </span>
            <h3 className="mt-3 text-[15px] font-bold leading-tight text-ink">{title}</h3>
            {!compact && <p className="mt-1 text-xs leading-relaxed text-slate-500">{m.blurb}</p>}
            <span className={cn("mt-3 inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide", c.soft, c.text)}>
              {m.science}
            </span>
          </Link>
        );
      })}
      {!scope && language.script_name && !only && (
        <Link
          href={`/${language.code}/alphabet`}
          className="group surface relative flex flex-col overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
        >
          <span className="font-kr grid size-11 place-items-center rounded-2xl bg-fuchsia-50 text-lg font-black text-fuchsia-700 transition group-hover:scale-110">
            한
          </span>
          <h3 className="mt-3 text-[15px] font-bold leading-tight text-ink">{language.script_name} guide</h3>
          {!compact && <p className="mt-1 text-xs leading-relaxed text-slate-500">Every letter with sound, mnemonic and a syllable builder.</p>}
          <span className="mt-3 inline-flex w-fit rounded-full bg-fuchsia-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-fuchsia-700">
            Foundations
          </span>
        </Link>
      )}
    </div>
  );
}
