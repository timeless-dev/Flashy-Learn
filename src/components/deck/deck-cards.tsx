import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { color, levelColor } from "@/lib/colors";
import type { Mastery } from "@/lib/progress/stats";
import type { Level, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, MasteryBar } from "../ui/primitives";

export function TopicCard({ lang, topic, mastery }: { lang: string; topic: Topic; mastery?: Mastery }) {
  const c = color(topic.color);
  const learned = mastery ? mastery.young + mastery.mature : 0;
  return (
    <Link
      href={`/${lang}/topics/${topic.slug}`}
      className="group surface flex flex-col p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="flex items-start justify-between">
        <span className={cn("grid size-12 place-items-center rounded-2xl text-2xl transition group-hover:scale-110", c.soft)}>
          {topic.icon ?? "📚"}
        </span>
        <span className="text-xs font-medium text-slate-400">{topic.card_count} cards</span>
      </div>
      <h3 className="mt-3 font-bold leading-tight text-ink">{topic.name}</h3>
      {topic.native_name && <p className="font-kr mt-0.5 text-sm text-slate-500">{topic.native_name}</p>}
      <div className="mt-auto pt-4">
        <MasteryBar
          learning={mastery?.learning ?? 0}
          young={mastery?.young ?? 0}
          mature={mastery?.mature ?? 0}
          total={topic.card_count}
        />
        <p className="mt-1.5 text-[11px] font-medium text-slate-400">
          {mastery?.seen ? `${learned} learned · ${mastery.seen}/${topic.card_count} started` : "Not started"}
        </p>
      </div>
    </Link>
  );
}

export function LevelCard({ lang, level, mastery }: { lang: string; level: Level; mastery?: Mastery }) {
  const c = levelColor(level.sort_order);
  const learned = mastery ? mastery.young + mastery.mature : 0;
  return (
    <Link
      href={`/${lang}/levels/${level.slug}`}
      className="group surface flex items-center gap-4 p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className={cn("grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-soft", c.gradient)}>
        <span className="text-xl font-black leading-none">{level.name.replace(/\D/g, "") || level.sort_order}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-bold text-ink">{level.name}</h3>
          {level.cefr && <Badge className={cn(c.soft, c.text)}>{level.cefr}</Badge>}
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{level.description}</p>
        <MasteryBar
          className="mt-2.5"
          learning={mastery?.learning ?? 0}
          young={mastery?.young ?? 0}
          mature={mastery?.mature ?? 0}
          total={level.card_count}
        />
        <p className="mt-1 text-[11px] font-medium text-slate-400">
          {learned}/{level.card_count} learned
          {level.target_words ? ` · exam target ~${level.target_words.toLocaleString()} words` : ""}
        </p>
      </div>
      <ChevronRight className="size-5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
    </Link>
  );
}

/** Groups levels by their tier (e.g. TOPIK I / TOPIK II). */
export function groupLevels(levels: Level[]) {
  const groups = new Map<string, Level[]>();
  for (const l of levels) {
    const k = l.tier ?? "Levels";
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  return [...groups.entries()];
}
