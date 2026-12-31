import Link from "next/link";
import { GAMES, MODES, modeHref } from "@/lib/modes";
import { SectionHeader } from "../ui/primitives";
import { ModeTileFace, modeTileClass } from "./mode-tile";

/** Every way to practise and every game, one tap away from a language's home. */
export function Shortcuts({ lang, examName }: { lang: string; examName?: string }) {
  return (
    <section>
      <SectionHeader title="Jump right in" subtitle="Pick one and start straight away." />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {[...MODES, ...GAMES].map((m) => (
          <li key={m.id}>
            <Link href={modeHref(lang, m)} className={modeTileClass(m)}>
              <ModeTileFace mode={m} title={m.id === "exam" && examName ? `${examName} practice` : m.title} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
