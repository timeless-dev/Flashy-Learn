import Link from "next/link";
import { color } from "@/lib/colors";
import { MODES, modeHref } from "@/lib/modes";
import { cn } from "@/lib/utils";
import { MODE_ICONS } from "./mode-icons";

/** The ways to practise one topic or level. */
export function ModeGrid({ lang, scope }: { lang: string; scope: { topic?: string; level?: string } }) {
  const modes = MODES.filter((m) => m.id !== "exam" || !scope.topic);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {modes.map((m) => {
        const Icon = MODE_ICONS[m.id];
        return (
          <Link
            key={m.id}
            href={modeHref(lang, m, scope)}
            className={cn("group relative flex min-h-44 flex-col overflow-hidden rounded-[1.75rem] p-5 text-ink transition duration-200 hover:-rotate-1 hover:scale-[1.02]", color(m.color).pop)}
          >
            <Icon
              className="absolute -bottom-4 -right-4 size-24 rotate-12 text-ink/15 transition duration-300 group-hover:rotate-0 group-hover:text-ink/25"
              strokeWidth={1.75}
            />
            <h3 className="font-display relative text-2xl uppercase leading-[0.92]">{m.title}</h3>
            <span className="relative mt-auto pt-4 text-[11px] font-bold">{m.science}</span>
          </Link>
        );
      })}
    </div>
  );
}
