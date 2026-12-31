import { color } from "@/lib/colors";
import type { ModeInfo } from "@/lib/modes";
import { cn } from "@/lib/utils";
import { MODE_ICONS } from "./mode-icons";

/** Small card for one activity. Goes on the link or button that holds a `ModeTileFace`. */
export const modeTileClass = (mode: ModeInfo) =>
  cn("group flex h-full min-h-28 w-full flex-col items-start justify-between gap-4 rounded-[1.5rem] p-4 text-left text-ink xl:p-3.5 transition duration-200 hover:-rotate-1 hover:scale-[1.03]", color(mode.color).pop);

export function ModeTileFace({ mode, title = mode.title }: { mode: ModeInfo; title?: string }) {
  const Icon = MODE_ICONS[mode.id];
  return (
    <>
      <Icon aria-hidden className="size-7 transition duration-300 group-hover:-rotate-12 group-hover:scale-110" strokeWidth={2.25} />
      <span className="font-display text-xl uppercase leading-[0.92] lg:text-lg lg:leading-[0.92]">{title}</span>
    </>
  );
}
