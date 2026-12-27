"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ContinueArrow } from "./continue-cta";

/** End of the landing header: sign in or sign up, or straight back to learning for someone who is signed in. */
export function AccountLinks({ languages, pickHref }: { languages: Language[]; pickHref?: string }) {
  const { user, authReady } = useProgress();
  const arrow = <ContinueArrow languages={languages} pickHref={pickHref} />;
  if (!isSupabaseConfigured || (authReady && user)) return arrow;
  return (
    <div className={cn("flex items-center gap-1 sm:gap-2", !authReady && "invisible")}>
      <Link href="/login" className="inline-flex h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-bold text-cream transition hover:text-ink max-[359px]:px-2 sm:px-4 sm:text-base">
        Sign in
      </Link>
      <Link
        href="/login?mode=signup"
        className="inline-flex h-11 items-center whitespace-nowrap rounded-full bg-cream px-4 text-sm font-bold text-ink transition hover:bg-lemon max-[359px]:px-3 sm:px-5 sm:text-base"
      >
        Sign up
      </Link>
    </div>
  );
}
