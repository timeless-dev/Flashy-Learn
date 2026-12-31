"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { modeHref, type ModeInfo } from "@/lib/modes";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ModeTileFace, modeTileClass } from "../dashboard/mode-tile";
import { Dialog } from "../ui/dialog";
import { FRIENDS } from "./languages/friends";

/** A card per activity. Tapping one asks for the language, and that opens the activity itself. */
export function ModePicker({ modes, languages }: { modes: ModeInfo[]; languages: Pick<Language, "code" | "name" | "native_name">[] }) {
  const [picked, setPicked] = useState<ModeInfo | null>(null);
  const close = () => setPicked(null);
  return (
    <>
      <ul className="mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {modes.map((m) => (
          <li key={m.id}>
            <button type="button" aria-haspopup="dialog" onClick={() => setPicked(m)} className={modeTileClass(m)}>
              <ModeTileFace mode={m} />
            </button>
          </li>
        ))}
      </ul>
      {picked && (
        <Dialog title={picked.title} onClose={close}>
          <p className="mb-4 font-medium leading-snug">In which language?</p>
          <ul className="grid gap-2">
            {languages.map((l) => {
              const friend = FRIENDS[l.code];
              return (
                <li key={l.code}>
                  <Link
                    href={modeHref(l.code, picked)}
                    onClick={close}
                    className={cn("group flex min-h-16 items-center gap-4 rounded-3xl px-4 py-2 transition duration-200 hover:scale-[1.02]", friend?.poster ?? "bg-tomato text-cream")}
                  >
                    <span className="grid w-12 shrink-0 place-items-center">{friend && <friend.Art className="die-cut w-11" />}</span>
                    <span className="flex-1">
                      <span className="font-display block text-2xl uppercase leading-none">{l.name}</span>
                      <span lang={l.code} data-study={l.code} className="block text-sm font-bold text-ink">
                        <span className="font-kr">{l.native_name}</span>
                      </span>
                    </span>
                    <ArrowRight aria-hidden className="size-5 shrink-0 text-ink transition group-hover:translate-x-0.5" strokeWidth={2.5} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Dialog>
      )}
    </>
  );
}
