import Link from "next/link";
import { cn } from "@/lib/utils";
import { Octopus } from "../art/octopus";

/** The name with an octopus for its second O. Inherits its text colour, so it works on tomato and on cream. */
export function Logo({
  href = "/",
  compact = false,
  className,
}: {
  href?: string;
  /** Only the octopus on phones, where the header has no room for the name. */
  compact?: boolean;
  className?: string;
}) {
  const letters = compact ? "max-sm:hidden" : undefined;
  return (
    <Link
      href={href}
      className={cn("group font-display inline-flex shrink-0 items-center text-[1.95rem] uppercase leading-none max-[24rem]:text-[1.65rem]", className)}
      aria-label="Wordopus home"
    >
      <span className={letters}>Word</span>
      <Octopus className="mx-[0.03em] mt-[0.1em] size-[1.24em] transition duration-300 group-hover:-rotate-12 group-hover:scale-110" />
      <span className={letters}>pus</span>
    </Link>
  );
}
