import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2", className)} aria-label="Flashy home">
      <span className="relative grid size-9 place-items-center">
        <span className="absolute inset-0 rotate-6 rounded-xl bg-fuchsia-400/80 transition group-hover:rotate-12" />
        <span className="absolute inset-0 -rotate-3 rounded-xl bg-brand-600 shadow-lift transition group-hover:-rotate-6" />
        <span className="font-kr relative text-[15px] font-black text-white">가</span>
      </span>
      <span className="text-lg font-extrabold tracking-tight text-ink">
        Flashy<span className="text-brand-600">.</span>
      </span>
    </Link>
  );
}
