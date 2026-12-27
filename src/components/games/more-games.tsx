import { cn } from "@/lib/utils";
import { Octopus } from "../art/octopus";

/** Keeps a place for the games to come. */
export function MoreGames({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 overflow-hidden rounded-[2rem] border-4 border-dashed border-ink/30 px-5 pt-5 text-ink sm:px-8", className)}>
      <div className="pb-5">
        <h3 className="font-display text-balance text-3xl uppercase leading-[0.92] sm:text-5xl">More games on the way</h3>
        <p className="mt-2 font-medium leading-snug">New ones will turn up here as soon as they’re ready to play.</p>
        {children}
      </div>
      <Octopus className="-mb-4 w-24 shrink-0 self-end sm:w-32" />
    </div>
  );
}
