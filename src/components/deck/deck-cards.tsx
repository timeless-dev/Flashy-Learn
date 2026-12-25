import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { color, levelColor } from "@/lib/colors";
import type { Mastery } from "@/lib/progress/stats";
import { levelBadge } from "@/lib/study-text";
import type { Level, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, MasteryBar } from "../ui/primitives";

export function TopicCard({ lang, topic, mastery }: { lang: string; topic: Topic; mastery?: Mastery }) {
  const c = color(topic.color);
  const learned = mastery ? mastery.young + mastery.mature : 0;
  return (
    <Link
      href={`/${lang}/topics/${topic.slug}`}
      className={cn("group flex flex-col rounded-[1.75rem] p-2 text-ink transition duration-200 hover:-rotate-1 hover:scale-[1.02]", c.pop)}
    >
      <div className="flex items-start justify-between px-3 pt-3">
        <span className="text-5xl leading-none transition duration-300 group-hover:-rotate-12 group-hover:scale-110">{topic.icon ?? "📚"}</span>
        <span className="text-xs font-bold">{topic.card_count.toLocaleString("en-US")} cards</span>
      </div>
      <div className="px-3 pb-4 pt-5">
        <h3 className="font-display text-balance text-2xl uppercase leading-[0.95] sm:text-[1.7rem]">{topic.name}</h3>
        {topic.native_name && <p lang={lang} className="font-kr mt-1 text-sm font-bold">{topic.native_name}</p>}
      </div>
      <div className="mt-auto rounded-[1.35rem] bg-card px-3.5 py-3">
        <MasteryBar
          learning={mastery?.learning ?? 0}
          young={mastery?.young ?? 0}
          mature={mastery?.mature ?? 0}
          total={topic.card_count}
        />
        <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
          {mastery?.seen ? `${learned} learned, ${mastery.seen} of ${topic.card_count} started` : "Not started"}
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
      className="group surface flex items-stretch gap-4 p-2.5 pr-4 transition duration-200 hover:-rotate-[0.6deg] hover:scale-[1.01]"
    >
      <div className={cn("grid w-20 shrink-0 place-items-center rounded-t-[2.5rem] rounded-b-2xl pt-2", c.pop)}>
        <span className="font-display text-5xl leading-none">{levelBadge(level)}</span>
      </div>
      <div className="min-w-0 flex-1 py-2">
        <div className="flex items-center gap-2">
          <h3 className="font-display truncate text-2xl uppercase leading-none text-ink">{level.name}</h3>
          {level.cefr && <Badge className={"bg-slate-100 text-ink"}>{level.cefr}</Badge>}
        </div>
        <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{level.description}</p>
        <MasteryBar
          className="mt-2.5"
          learning={mastery?.learning ?? 0}
          young={mastery?.young ?? 0}
          mature={mastery?.mature ?? 0}
          total={level.card_count}
        />
        <p className="mt-1 text-[11px] font-semibold text-slate-500">
          {learned} of {level.card_count.toLocaleString("en-US")} learned
          {level.target_words ? `, exam expects about ${level.target_words.toLocaleString()}` : ""}
        </p>
      </div>
      <ChevronRight className="size-5 shrink-0 self-center text-ink transition group-hover:translate-x-0.5" />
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
