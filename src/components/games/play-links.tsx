import Link from "next/link";
import { GAMES, modeHref } from "@/lib/modes";
import { MODE_ICONS } from "../dashboard/mode-icons";
import { buttonVariants } from "../ui/button";

/** The games, with the words of one topic or level. */
export function PlayLinks({ lang, scope }: { lang: string; scope: { topic?: string; level?: string } }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <p className="mr-1 text-sm font-bold text-ink">Play with these words:</p>
      {GAMES.map((g) => {
        const Icon = MODE_ICONS[g.id];
        return (
          <Link key={g.id} href={modeHref(lang, g, scope)} className={buttonVariants({ variant: "dark" })}>
            <Icon className="size-4" /> {g.title}
          </Link>
        );
      })}
    </div>
  );
}
