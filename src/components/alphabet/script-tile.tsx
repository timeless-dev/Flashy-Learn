import Link from "next/link";
import { SCRIPT_GUIDES } from "./guides";

/** The way to the letters from a language's home. */
export function ScriptTile({ lang, name }: { lang: string; name: string }) {
  const tile = SCRIPT_GUIDES[lang]?.tile;
  return (
    <Link href={`/${lang}/alphabet`} className="group relative flex min-h-36 flex-col justify-center overflow-hidden rounded-[2rem] bg-candy p-6 text-ink transition duration-200 hover:scale-[1.01] sm:p-7">
      {tile && <span className="font-display absolute -bottom-3 -right-2 rotate-12 sm:right-8 text-8xl leading-none text-ink/20 transition duration-300 group-hover:rotate-0">{tile.sign}</span>}
      <h2 className="font-display relative text-4xl uppercase leading-[0.92]">{name} guide</h2>
      <p className="relative mt-3 max-w-xl text-[15px] font-medium leading-snug">{tile?.text ?? "Every letter with its sound and a memory hook."}</p>
    </Link>
  );
}
